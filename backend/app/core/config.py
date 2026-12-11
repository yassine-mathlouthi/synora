from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True)

    app_env: Literal["development", "production"] = "development"
    app_name: str = "ResearchAI"
    database_url: str = Field(repr=False)
    cors_origins: list[str] = ["http://localhost:3000"]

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
