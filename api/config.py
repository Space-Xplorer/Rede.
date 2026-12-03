"""
Application settings loaded from environment / .env file.
All configuration lives here — nothing is hardcoded elsewhere.
"""
from functools import lru_cache
from typing import Annotated

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    app_env: str = "development"
    app_secret_key: str = "dev-secret-change-in-production"
    log_level: str = "INFO"

    # Database
    database_url: str = "sqlite+aiosqlite:///./data/rede.db"

    # API server
    api_host: str = "127.0.0.1"
    api_port: int = 8000
    api_reload: bool = True

    # CORS
    cors_origins: Annotated[list[str], NoDecode] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # MCP
    mcp_enabled: bool = True

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_cors(cls, v: str | list[str]) -> list[str]:
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(",")]
        return v

    @property
    def is_development(self) -> bool:
        return self.app_env == "development"

    @property
    def is_sqlite(self) -> bool:
        return "sqlite" in self.database_url


@lru_cache
def get_settings() -> Settings:
    """Return cached settings singleton."""
    return Settings()
