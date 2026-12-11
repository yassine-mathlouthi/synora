import asyncio
from collections.abc import AsyncIterator
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Header, HTTPException, Query, Request, Response
from fastapi.responses import StreamingResponse

from app.models.research import ResearchRun
from app.repositories.research import EVENT_BATCH, ResearchRepository
from app.schemas.research import (
    AgentEvent,
    OpenAIUsageSummary,
    RenameRequest,
    ResearchRequest,
    RunDetail,
    RunStatus,
    RunSummary,
    SavedResearchRequest,
)
from app.services.execution import ExecutionManager, ExecutionUnavailable


def research_router(repository: ResearchRepository, execution: ExecutionManager) -> APIRouter:
    router = APIRouter(prefix="/research", tags=["research"])

    async def require_run(run_id: UUID) -> ResearchRun:
        run = await repository.get(run_id)
        if run is None:
            raise HTTPException(404, "Research project not found")
        return run

    @router.get("")
    async def list_runs(
        q: Annotated[str, Query(max_length=120)] = "",
        status: RunStatus | None = None,
        offset: Annotated[int, Query(ge=0, le=10000)] = 0,
    ) -> list[RunSummary]:
        return [
            RunSummary.model_validate(run) for run in await repository.list_runs(q, status, offset)
        ]

    @router.post("", status_code=201)
    async def create_run(body: ResearchRequest) -> RunDetail:
        try:
            return RunDetail.model_validate(await execution.start(body))
        except ExecutionUnavailable as error:
            raise HTTPException(503, str(error)) from None

    @router.get("/usage")
    async def usage_summary() -> OpenAIUsageSummary:
        return await repository.openai_usage_summary()

    @router.get("/{run_id}")
    async def get_run(run_id: UUID) -> RunDetail:
        return RunDetail.model_validate(await require_run(run_id))

    @router.patch("/{run_id}")
    async def rename_run(run_id: UUID, body: RenameRequest) -> RunSummary:
        run = await repository.rename(run_id, body.title)
        if run is None:
            raise HTTPException(404, "Research project not found")
        return RunSummary.model_validate(run)

    @router.delete("/{run_id}", status_code=204)
    async def delete_run(run_id: UUID) -> Response:
        await require_run(run_id)
        if not await repository.delete(run_id):
            raise HTTPException(409, "Cancel the active run before deleting it")
        return Response(status_code=204)

    @router.post("/{run_id}/rerun", status_code=201)
    async def rerun(run_id: UUID) -> RunDetail:
        run = await require_run(run_id)
        return await create_run(SavedResearchRequest.model_validate(run.request).as_brief())

    @router.post("/{run_id}/cancel", status_code=204)
    async def cancel(run_id: UUID) -> Response:
        await require_run(run_id)
        if not await execution.cancel(run_id):
            raise HTTPException(409, "Research is already finished")
        return Response(status_code=204)

    @router.get("/{run_id}/events")
    async def stream(
        run_id: UUID, request: Request, last_event_id: Annotated[int, Header(ge=0)] = 0
    ) -> StreamingResponse:
        await require_run(run_id)

        async def generate() -> AsyncIterator[str]:
            cursor = last_event_id
            idle = 0
            yield "retry: 2000\n\n"
            while not await request.is_disconnected():
                terminal, events = await repository.events(run_id, cursor)
                for event in events:
                    cursor = event.id
                    data = AgentEvent.model_validate(event.payload).model_dump_json()
                    yield f"id: {cursor}\nevent: agent\ndata: {data}\n\n"
                if len(events) == EVENT_BATCH:
                    continue
                if terminal:
                    yield "event: finished\ndata: {}\n\n"
                    return
                if events:
                    idle = 0
                elif idle >= 15:
                    yield ": heartbeat\n\n"
                    idle = 0
                idle += 1
                await asyncio.sleep(1)

        return StreamingResponse(
            generate(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    return router
