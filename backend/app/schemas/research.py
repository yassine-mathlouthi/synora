from datetime import datetime
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=800)]
Specialist = Literal["market", "competitor", "financial", "risk"]
Agent = Literal["planner", "market", "competitor", "financial", "risk", "verification", "strategy"]
AgentStatus = Literal[
    "pending", "running", "waiting", "completed", "failed", "skipped", "cancelled"
]
RunStatus = Literal["queued", "running", "completed", "failed", "cancelled"]
SPECIALISTS: tuple[Specialist, ...] = ("market", "competitor", "financial", "risk")


class ResearchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=12, max_length=600)
    ]
    market: Short
    objective: Short
    industry: Short | None = None
    context: Text | None = None
    depth: Literal["focused", "standard"] = "focused"


class SavedResearchRequest(ResearchRequest):
    # Accept the provider field in older database rows, not in new API requests.
    provider: str | None = Field(default=None, exclude=True)

    def as_brief(self) -> ResearchRequest:
        return ResearchRequest.model_validate(self.model_dump())


class RenameRequest(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class Assignment(BaseModel):
    agent: Specialist
    objective: Short
    query: Short


class Plan(BaseModel):
    assignments: list[Assignment] = Field(min_length=1, max_length=4)

    @model_validator(mode="after")
    def unique_agents(self) -> Self:
        if len({item.agent for item in self.assignments}) != len(self.assignments):
            raise ValueError("Each specialist can be assigned only once")
        return self


class Source(BaseModel):
    id: str
    title: str
    url: str
    publisher: str
    retrieved_at: datetime
    excerpt: str
    reliability: Literal["secondary reference"] = "secondary reference"


class Finding(BaseModel):
    title: Short
    detail: Text
    kind: Literal["fact", "estimate", "assumption"]
    source_ids: list[Short] = Field(max_length=5)


class AgentFindings(BaseModel):
    findings: list[Finding] = Field(max_length=7)
    gaps: list[Short] = Field(max_length=5)


class Assessment(BaseModel):
    finding_id: Short
    verdict: Literal["supported", "unsupported", "conflicting"]
    reason: Short


class Verification(BaseModel):
    assessments: list[Assessment] = Field(max_length=28)
    follow_up: Assignment | None


class Strategy(BaseModel):
    recommendation: Text
    next_steps: list[Short] = Field(min_length=1, max_length=5)
    finding_ids: list[Short] = Field(max_length=8)
    caveats: list[Short] = Field(max_length=6)


class ReportFinding(Finding):
    id: str
    agent: Specialist
    assessment: Assessment | None = None


class Report(BaseModel):
    strategy: Strategy
    findings: list[ReportFinding]
    sources: list[Source]
    gaps: list[str]


class Usage(BaseModel):
    input_tokens: int = Field(ge=0)
    output_tokens: int = Field(ge=0)


class OpenAIUsageSummary(BaseModel):
    requests: int
    input_tokens: int
    output_tokens: int
    priced_requests: int
    estimated_cost_usd: float | None


class AgentEvent(BaseModel):
    agent: Agent
    status: AgentStatus
    activity: str
    objective: str | None = None
    dependencies: list[Agent] = Field(default_factory=list)
    duration_ms: int | None = None
    attempt: int | None = None
    usage: Usage | None = None
    tool: str | None = None
    sources: list[Source] = Field(default_factory=list)


class RunSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    status: RunStatus
    created_at: datetime


class RunDetail(RunSummary):
    request: SavedResearchRequest
    report: Report | None
    error: str | None
