from typing import Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError

LOW_COST_OPENAI_MODEL = "gpt-6-luna"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True)

    app_env: Literal["development", "production"] = "development"
    app_name: str = "ResearchAI"
    database_url: str = Field(repr=False)
    cors_origins: list[str] = ["http://localhost:3000"]

    openai_api_key: SecretStr | None = None
    openai_model: str = Field(LOW_COST_OPENAI_MODEL, min_length=1, max_length=120)
    research_timeout_seconds: int = Field(300, ge=30, le=1800)
    research_max_retries: int = Field(0, ge=0, le=2)
    research_output_tokens: int = Field(1500, ge=800, le=6000)
    research_user_agent: str = "ResearchAI/0.1 (local business research)"

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, value: str) -> str:
        try:
            url = make_url(value)
        except (ArgumentError, ValueError):
            raise ValueError("Expected a PostgreSQL asyncpg connection URL") from None
        if url.drivername != "postgresql+asyncpg" or not url.database:
            raise ValueError("Expected a PostgreSQL asyncpg connection URL")
        return value
