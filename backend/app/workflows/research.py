import asyncio
import json
import operator
from collections.abc import Awaitable, Callable
from time import monotonic
from typing import Annotated, Literal, TypedDict, TypeVar

from langgraph.graph import END, START, StateGraph
from langgraph.types import Send
from pydantic import BaseModel

from app.agents import prompts
from app.core.config import Settings
from app.providers.inference import Inference, InferenceError
from app.schemas.research import (
    SPECIALISTS,
    Agent,
    AgentEvent,
    AgentFindings,
    Assignment,
    Plan,
    Report,
    ReportFinding,
    ResearchRequest,
    Source,
    Strategy,
    Usage,
    Verification,
)
from app.tools.wikimedia import SearchUnavailable, WikimediaSearch, index_sources

Output = TypeVar("Output", bound=BaseModel)
Emit = Callable[[AgentEvent], Awaitable[None]]


class Scope(BaseModel):
    allowed: bool


class SpecialistResult(BaseModel):
    findings: list[ReportFinding]
    sources: list[Source]
    gaps: list[str]


class ResearchState(TypedDict, total=False):
    plan: Plan
    results: Annotated[list[SpecialistResult], operator.add]
    verification: Verification
    refined: bool
    report: Report


class Delegation(TypedDict):
    assignment: Assignment
    refined: bool


def as_data(**values: object) -> str:
    return json.dumps(values, default=_encode, ensure_ascii=False)


def _encode(value: object) -> object:
    if isinstance(value, BaseModel):
        return value.model_dump(mode="json")
    raise TypeError(f"Cannot encode {type(value).__name__}")


class ResearchWorkflow:
    def __init__(
        self,
        request: ResearchRequest,
        inference: Inference,
        search: WikimediaSearch,
        settings: Settings,
        emit: Emit,
    ) -> None:
        self.request, self.inference, self.search = request, inference, search
        self.settings, self.emit = settings, emit

    async def generate(
        self, agent: Agent, instructions: str, data: str, schema: type[Output]
    ) -> tuple[Output, Usage | None]:
        for attempt in range(1, self.settings.research_max_retries + 2):
            try:
                return await self.inference.generate(
                    prompts.DATA_BOUNDARY + "\n" + instructions, data, schema
                )
            except InferenceError as error:
                if not error.retryable or attempt > self.settings.research_max_retries:
                    raise
                await self.emit(
                    AgentEvent(
                        agent=agent,
                        status="running",
                        attempt=attempt + 1,
                        activity=f"Retrying: {error}",
                    )
                )
                await asyncio.sleep(attempt * 2)
        raise RuntimeError("Unreachable retry state")

    async def plan(self, state: ResearchState) -> ResearchState:
        start = monotonic()
        await self.emit(
            AgentEvent(agent="planner", status="running", activity="Defining research scope")
        )
        try:
            scope, scope_usage = await self.generate(
                "planner", prompts.SCOPE, self.request.model_dump_json(), Scope
            )
            if not scope.allowed:
                raise InferenceError("This request is outside supported business research scope")
            plan, usage = await self.generate(
                "planner", prompts.PLANNER, self.request.model_dump_json(), Plan
            )
        except InferenceError as error:
            await self.emit(AgentEvent(agent="planner", status="failed", activity=str(error)))
            raise
        if self.request.depth == "focused":
            plan.assignments = plan.assignments[:2]
        selected = {assignment.agent: assignment for assignment in plan.assignments}
        if scope_usage and usage:
            usage = Usage(
                input_tokens=scope_usage.input_tokens + usage.input_tokens,
                output_tokens=scope_usage.output_tokens + usage.output_tokens,
            )
        await self.emit(
            AgentEvent(
                agent="planner",
                status="completed",
                usage=usage,
                duration_ms=elapsed(start),
                activity=f"Delegated {len(selected)} tasks",
            )
        )
        for agent in SPECIALISTS:
            assignment = selected.get(agent)
            await self.emit(
                AgentEvent(
                    agent=agent,
                    status="waiting" if assignment else "skipped",
                    activity="Ready for delegation" if assignment else "Not selected",
                    dependencies=["planner"],
                    objective=assignment.objective if assignment else None,
                )
            )
        await self.emit(
            AgentEvent(
                agent="verification",
                status="waiting",
                activity="Waiting for research",
                dependencies=[assignment.agent for assignment in plan.assignments],
            )
        )
        await self.emit(
            AgentEvent(
                agent="strategy",
                status="waiting",
                activity="Waiting for verification",
                dependencies=["verification"],
            )
        )
        return {"plan": plan, "refined": False}

    def dispatch(self, state: ResearchState) -> list[Send]:
        return [
            Send("specialist", Delegation(assignment=item, refined=False))
            for item in state["plan"].assignments
        ]

    async def specialist(self, state: Delegation) -> ResearchState:
        assignment = state["assignment"]
        agent, refined = assignment.agent, state["refined"]
        start = monotonic()
        await self.emit(
            AgentEvent(
                agent=agent,
                status="running",
                objective=assignment.objective,
                activity="Searching Wikimedia" if not refined else "Refining evidence",
                tool="Wikimedia search",
            )
        )
        gaps: list[str] = []
        try:
            sources = await self.search.search(
                assignment.query, 2 if self.request.depth == "focused" else 4
            )
        except SearchUnavailable as error:
            sources = []
            gaps.append(str(error))
        await self.emit(
            AgentEvent(
                agent=agent, status="running", activity="Analyzing source excerpts", sources=sources
            )
        )
        try:
            output, usage = await self.generate(
                agent,
                prompts.SPECIALIST[agent] + "\n" + prompts.FINDINGS,
                as_data(request=self.request, objective=assignment.objective, sources=sources),
                AgentFindings,
            )
        except InferenceError as error:
            await self.emit(
                AgentEvent(
                    agent=agent, status="failed", activity=str(error), duration_ms=elapsed(start)
                )
            )
            return {
                "results": [
                    SpecialistResult(findings=[], sources=sources, gaps=[*gaps, str(error)])
                ]
            }
        allowed = {source.id for source in sources}
        findings = []
        for i, finding in enumerate(output.findings, 1):
            citations = list(dict.fromkeys(item for item in finding.source_ids if item in allowed))
            if finding.kind == "fact" and not citations:
                gaps.append(f"No source for: {finding.title}")
                continue
            fields = finding.model_dump(exclude={"source_ids"})
            findings.append(
                ReportFinding.model_validate(
                    {
                        **fields,
                        "source_ids": citations,
                        "agent": agent,
                        "id": f"{agent}-{'r' if refined else 'i'}{i}",
                    }
                )
            )
        await self.emit(
            AgentEvent(
                agent=agent,
                status="completed",
                duration_ms=elapsed(start),
                usage=usage,
                activity=f"Recorded {len(findings)} findings",
            )
        )
        return {
            "results": [
                SpecialistResult(findings=findings, sources=sources, gaps=[*gaps, *output.gaps])
            ]
        }

    async def verify(self, state: ResearchState) -> ResearchState:
        start = monotonic()
        await self.emit(
            AgentEvent(agent="verification", status="running", activity="Checking evidence")
        )
        sources = index_sources(
            [source for result in state["results"] for source in result.sources]
        )
        facts = [
            item for result in state["results"] for item in result.findings if item.kind == "fact"
        ]
        try:
            verification, usage = await self.generate(
                "verification",
                prompts.VERIFY,
                as_data(
                    facts=facts,
                    sources=list(sources.values()),
                    plan=state["plan"],
                    request=self.request,
                    follow_up_budget=int(not state["refined"]),
                ),
                Verification,
            )
        except InferenceError as error:
            await self.emit(
                AgentEvent(
                    agent="verification",
                    status="failed",
                    activity=str(error),
                    duration_ms=elapsed(start),
                )
            )
            return {"verification": Verification(assessments=[], follow_up=None)}
        await self.emit(
            AgentEvent(
                agent="verification",
                status="completed",
                duration_ms=elapsed(start),
                usage=usage,
                activity="Evidence review complete",
            )
        )
        return {"verification": verification}

    def after_verification(self, state: ResearchState) -> Send | Literal["strategy"]:
        follow_up = state["verification"].follow_up
        if (
            not state["refined"]
            and follow_up
            and any(item.agent == follow_up.agent for item in state["plan"].assignments)
        ):
            return Send("refine", Delegation(assignment=follow_up, refined=True))
        return "strategy"

    async def refine(self, state: Delegation) -> ResearchState:
        return {**await self.specialist(state), "refined": True}

    async def synthesize(self, state: ResearchState) -> ResearchState:
        start = monotonic()
        await self.emit(
            AgentEvent(agent="strategy", status="running", activity="Synthesizing recommendations")
        )
        findings = [finding for result in state["results"] for finding in result.findings]
        assessments = {item.finding_id: item for item in state["verification"].assessments}
        for finding in findings:
            if finding.kind == "fact":
                finding.assessment = assessments.get(finding.id)
        supported = [
            item for item in findings if item.assessment and item.assessment.verdict == "supported"
        ]
        hypotheses = [item for item in findings if item.kind != "fact"]
        gaps = list(dict.fromkeys(gap for result in state["results"] for gap in result.gaps))
        if not supported:
            gaps.append("No factual claims were marked supported by the verifier.")
        try:
            strategy, usage = await self.generate(
                "strategy",
                prompts.STRATEGY,
                as_data(
                    request=self.request, supported=supported, hypotheses=hypotheses, gaps=gaps
                ),
                Strategy,
            )
        except InferenceError as error:
            await self.emit(
                AgentEvent(
                    agent="strategy",
                    status="failed",
                    activity=str(error),
                    duration_ms=elapsed(start),
                )
            )
            strategy = Strategy(
                recommendation="No strategic recommendation could be generated.",
                next_steps=["Review the evidence and rerun when inference is available."],
                finding_ids=[],
                caveats=[],
            )
        else:
            allowed = {item.id for item in supported}
            strategy.finding_ids = list(
                dict.fromkeys(item for item in strategy.finding_ids if item in allowed)
            )
            await self.emit(
                AgentEvent(
                    agent="strategy",
                    status="completed",
                    duration_ms=elapsed(start),
                    usage=usage,
                    activity="Report assembled",
                )
            )
        return {
            "report": Report(
                strategy=strategy,
                findings=findings,
                gaps=gaps,
                sources=list(
                    index_sources(
                        [source for result in state["results"] for source in result.sources]
                    ).values()
                ),
            )
        }

    async def run(self) -> Report:
        graph = StateGraph(ResearchState)
        graph.add_node("planner", self.plan)
        graph.add_node("specialist", self.specialist)
        graph.add_node("verification", self.verify)
        graph.add_node("refine", self.refine)
        graph.add_node("strategy", self.synthesize)
        graph.add_edge(START, "planner")
        graph.add_conditional_edges("planner", self.dispatch, ["specialist"])
        graph.add_edge("specialist", "verification")
        graph.add_conditional_edges("verification", self.after_verification, ["refine", "strategy"])
        graph.add_edge("refine", "verification")
        graph.add_edge("strategy", END)
        async with asyncio.timeout(self.settings.research_timeout_seconds):
            result = await graph.compile().ainvoke({}, config={"recursion_limit": 10})
        return Report.model_validate(result["report"])


def elapsed(start: float) -> int:
    return round((monotonic() - start) * 1000)
