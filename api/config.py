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

    # Rate limiting (generous defaults for testing; tighten via .env if needed)
    rate_limit_enabled: bool = True
    rate_limit_window_seconds: int = 60
    rate_limit_general_rpm: int = 240
    rate_limit_heavy_rpm: int = 30

    # Collectors — Adzuna
    adzuna_app_id: str = ""
    adzuna_app_key: str = ""
    adzuna_country: str = "in"
    adzuna_queries: Annotated[list[str], NoDecode] = [
        "software engineer intern",
        "ai machine learning intern",
        "python developer intern",
    ]
    adzuna_results_per_page: int = 20

    # LLM — Groq (free-tier safe: bundled batching + score threshold)
    groq_api_key: str = ""
    groq_primary_model: str = "openai/gpt-oss-120b"
    groq_fallback_model: str = "openai/gpt-oss-20b"
    groq_tertiary_model: str = "qwen/qwen3.8-27b"
    groq_batch_size: int = 10
    groq_explain_min_score: int = 55
    groq_max_explain_per_run: int = 40

    @field_validator("cors_origins", "adzuna_queries", mode="before")
    @classmethod
    def split_cors(cls, v: str | list[str]) -> list[str]:
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(",") if origin.strip()]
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
