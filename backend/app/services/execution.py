import asyncio
import logging
from uuid import UUID

import httpx
from openai import AsyncOpenAI

from app.core.config import Settings
from app.models.research import ResearchRun
from app.providers.inference import Inference, InferenceError, OllamaInference, OpenAIInference
from app.repositories.research import ResearchRepository
from app.schemas.research import AgentEvent, ResearchRequest
from app.tools.wikimedia import WikimediaSearch
from app.workflows.research import ResearchWorkflow

log = logging.getLogger(__name__)


class ExecutionUnavailable(Exception):
    pass


class ExecutionManager:
    def __init__(
        self,
        repository: ResearchRepository,
        settings: Settings,
        client: httpx.AsyncClient,
        openai: AsyncOpenAI | None,
    ) -> None:
        self.repository, self.settings, self.client, self.openai = (
            repository,
            settings,
            client,
            openai,
        )
        self.search = WikimediaSearch(client, settings.research_user_agent)
        self.tasks: dict[UUID, asyncio.Task[None]] = {}
        self.lock = asyncio.Lock()

    async def start(self, request: ResearchRequest) -> ResearchRun:
        provider = request.provider or self.settings.default_ai_provider
        inference: Inference
        if provider == "openai":
            if self.openai is None:
                raise ExecutionUnavailable("Configure an OpenAI API key on the server first")
            inference = OpenAIInference(
                self.openai, self.settings.openai_model, self.settings.research_output_tokens
            )
        else:
            inference = OllamaInference(self.client, self.settings)
        async with self.lock:
            if len(self.tasks) >= 2:
                raise ExecutionUnavailable("Both execution slots are busy. Try again shortly.")
            request = request.model_copy(update={"provider": provider})
            run = await self.repository.create(request)
            self.tasks[run.id] = asyncio.create_task(self.execute(run.id, request, inference))
            self.tasks[run.id].add_done_callback(lambda task: self.forget(run.id, task))
            return run

    def forget(self, run_id: UUID, task: asyncio.Task[None]) -> None:
        self.tasks.pop(run_id, None)
        if not task.cancelled() and task.exception() is not None:
            log.error("Could not persist terminal status for run %s", run_id)

    async def execute(self, run_id: UUID, request: ResearchRequest, inference: Inference) -> None:
        async def emit(event: AgentEvent) -> None:
            await self.repository.append(run_id, event)

        try:
            if not await self.repository.transition(run_id, "running"):
                return
            report = await ResearchWorkflow(
                request, inference, self.search, self.settings, emit
            ).run()
            await self.repository.transition(run_id, "completed", report=report)
        except asyncio.CancelledError:
            raise
        except TimeoutError:
            await self.repository.transition(run_id, "failed", error="Research time limit reached")
        except InferenceError as error:
            await self.repository.transition(run_id, "failed", error=str(error))
        except Exception as error:
            log.error("Research run %s failed (%s)", run_id, type(error).__name__)
            await self.repository.transition(
                run_id, "failed", error="Unexpected research execution error"
            )

    async def cancel(self, run_id: UUID) -> bool:
        if not await self.repository.transition(run_id, "cancelled"):
            return False
        task = self.tasks.get(run_id)
        if task:
            task.cancel()
        return True

    async def shutdown(self) -> None:
        tasks = list(self.tasks.values())
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
