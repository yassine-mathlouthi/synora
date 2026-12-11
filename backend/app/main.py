from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from openai import AsyncOpenAI
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncEngine, async_sessionmaker, create_async_engine

from app.api.research import research_router
from app.core.config import Settings
from app.providers.inference import OpenAIInference
from app.repositories.research import ResearchRepository
from app.services.execution import ExecutionManager
from app.tools.wikimedia import WikimediaSearch


def create_app() -> FastAPI:
    settings = Settings()

    key = settings.openai_api_key.get_secret_value().strip() if settings.openai_api_key else ""
    if not key:
        raise RuntimeError("Set OPENAI_API_KEY in the backend environment to start ResearchAI")

    engine = create_async_engine(settings.database_url, pool_pre_ping=True, hide_parameters=True)
    repository = ResearchRepository(async_sessionmaker(engine, expire_on_commit=False))
    client = httpx.AsyncClient(timeout=httpx.Timeout(90, connect=5), trust_env=False)
    openai = AsyncOpenAI(
        api_key=key, base_url="https://api.openai.com/v1", max_retries=0, timeout=90
    )
    search = WikimediaSearch(client, settings.research_user_agent)
    inference = OpenAIInference(
        openai,
        settings.openai_model,
        settings.research_output_tokens,
        repository.record_openai_usage,
    )
    execution = ExecutionManager(repository, settings, search, inference)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.engine = engine
        try:
            await repository.recover_interrupted()
            yield
        finally:
            await execution.shutdown()
            await client.aclose()
            await openai.close()
            await engine.dispose()

    app = FastAPI(title=settings.app_name, lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "Last-Event-ID"],
    )

    @app.get("/health")
    async def health(request: Request) -> dict[str, str]:
        engine: AsyncEngine = request.app.state.engine
        try:
            async with engine.connect() as connection:
                await connection.execute(text("SELECT 1"))
        except (SQLAlchemyError, OSError):
            raise HTTPException(503, "Database unavailable") from None
        return {"status": "ok"}

    app.include_router(research_router(repository, execution))
    return app
