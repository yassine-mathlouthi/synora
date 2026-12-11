import asyncio
import logging
from uuid import UUID

from app.core.config import Settings
from app.models.research import ResearchRun
from app.providers.inference import Inference, InferenceError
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
        search: WikimediaSearch,
        inference: Inference,
    ) -> None:
        self.repository = repository
        self.settings = settings
        self.search = search
        self.inference = inference
        self.tasks: dict[UUID, asyncio.Task[None]] = {}
        self.lock = asyncio.Lock()

    async def start(self, request: ResearchRequest) -> ResearchRun:
        async with self.lock:
            if len(self.tasks) >= 2:
                raise ExecutionUnavailable("Both execution slots are busy. Try again shortly.")
            run = await self.repository.create(request)
            self.tasks[run.id] = asyncio.create_task(self.execute(run.id, request))
            self.tasks[run.id].add_done_callback(lambda task: self.forget(run.id, task))
            return run

    def forget(self, run_id: UUID, task: asyncio.Task[None]) -> None:
        self.tasks.pop(run_id, None)
        if not task.cancelled() and task.exception() is not None:
            log.error("Could not persist terminal status for run %s", run_id)

    async def execute(self, run_id: UUID, request: ResearchRequest) -> None:
        async def emit(event: AgentEvent) -> None:
            await self.repository.append(run_id, event)

        try:
            if not await self.repository.transition(run_id, "running"):
                return
            report = await ResearchWorkflow(
                request, self.inference, self.search, self.settings, emit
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
