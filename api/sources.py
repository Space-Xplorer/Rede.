"""
Sources configuration loader (sources.yaml).

Defines which zero-key ATS boards (Greenhouse, Lever, Ashby) and public feeds
(Remotive) Rede. fetches during a pipeline refresh, with per-board and total caps.
"""
from __future__ import annotations

import os
from pathlib import Path

import yaml
from pydantic import BaseModel, Field


class BoardTarget(BaseModel):
    token: str = Field(min_length=1, max_length=100, pattern=r"^[a-zA-Z0-9_-]+$")
    name: str = Field(default="", max_length=120)
    preferred: bool = False


class RemotiveSourceConfig(BaseModel):
    enabled: bool = True
    category: str = Field(default="software-dev", pattern=r"^[a-z0-9-]+$", max_length=64)
    limit: int = Field(default=15, ge=1, le=100)


class SourcesConfig(BaseModel):
    max_jobs_per_board: int = Field(default=15, ge=1, le=100)
    max_total_per_refresh: int = Field(default=60, ge=1, le=500)
    title_keywords: list[str] = Field(default_factory=list)
    greenhouse: list[BoardTarget] = Field(default_factory=list)
    lever: list[BoardTarget] = Field(default_factory=list)
    ashby: list[BoardTarget] = Field(default_factory=list)
    remotive: RemotiveSourceConfig = Field(default_factory=RemotiveSourceConfig)


def _sources_path() -> Path:
    env_path = os.environ.get("SOURCES_PATH")
    if env_path:
        return Path(env_path)
    return Path(__file__).parent.parent / "sources.yaml"


def load_sources(path: Path | None = None) -> SourcesConfig:
    resolved = path or _sources_path()
    if not resolved.exists():
        return SourcesConfig()
    raw = yaml.safe_load(resolved.read_text(encoding="utf-8")) or {}
    return SourcesConfig.model_validate(raw)
