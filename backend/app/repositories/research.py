from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.models.research import ResearchEvent, ResearchRun
from app.schemas.research import AgentEvent, Report, ResearchRequest, RunStatus

ACTIVE = ("queued", "running")
EVENT_BATCH = 100


class ResearchRepository:
    def __init__(self, sessions: async_sessionmaker[AsyncSession]) -> None:
        self.sessions = sessions

    async def create(self, request: ResearchRequest) -> ResearchRun:
        async with self.sessions.begin() as session:
            run = ResearchRun(title=request.question[:120], request=request.model_dump(mode="json"))
            session.add(run)
            await session.flush()
            return run

    async def list_runs(
        self, search: str, status: RunStatus | None, offset: int
    ) -> list[ResearchRun]:
        query = select(ResearchRun).order_by(ResearchRun.created_at.desc(), ResearchRun.id.desc())
        if search:
            query = query.where(ResearchRun.title.icontains(search, autoescape=True))
        if status:
            query = query.where(ResearchRun.status == status)
        async with self.sessions() as session:
            return list(await session.scalars(query.offset(offset).limit(30)))

    async def get(self, run_id: UUID) -> ResearchRun | None:
        async with self.sessions() as session:
            return await session.get(ResearchRun, run_id)

    async def rename(self, run_id: UUID, title: str) -> ResearchRun | None:
        async with self.sessions.begin() as session:
            run = await session.get(ResearchRun, run_id, with_for_update=True)
            if run:
                run.title = title
            return run

    async def delete(self, run_id: UUID) -> bool:
        async with self.sessions.begin() as session:
            run = await session.get(ResearchRun, run_id, with_for_update=True)
            if run is None or run.status in ACTIVE:
                return False
            await session.delete(run)
            return True

    async def transition(
        self,
        run_id: UUID,
        status: RunStatus,
        *,
        error: str | None = None,
        report: Report | None = None,
    ) -> bool:
        async with self.sessions.begin() as session:
            run = await session.get(ResearchRun, run_id, with_for_update=True)
            if run is None or run.status not in ACTIVE:
                return False
            run.status = status
            run.error = error
            run.report = report.model_dump(mode="json") if report else None
            return True

    async def append(self, run_id: UUID, event: AgentEvent) -> None:
        async with self.sessions.begin() as session:
            # Serialize inserts for the same run so SSE never skips an uncommitted event ID.
            run = await session.get(ResearchRun, run_id, with_for_update=True)
            if run and run.status in ACTIVE:
                session.add(ResearchEvent(run_id=run_id, payload=event.model_dump(mode="json")))

    async def events(self, run_id: UUID, cursor: int) -> tuple[bool, list[ResearchEvent]]:
        async with self.sessions() as session:
            status = await session.scalar(
                select(ResearchRun.status).where(ResearchRun.id == run_id)
            )
            events = await session.scalars(
                select(ResearchEvent)
                .where(ResearchEvent.run_id == run_id, ResearchEvent.id > cursor)
                .order_by(ResearchEvent.id)
                .limit(EVENT_BATCH)
            )
            return status not in ACTIVE, list(events)

    async def recover_interrupted(self) -> None:
        async with self.sessions.begin() as session:
            await session.execute(
                update(ResearchRun)
                .where(ResearchRun.status.in_(ACTIVE))
                .values(
                    status="failed",
                    error="Execution was interrupted by a server restart. Rerun to continue.",
                )
            )
