"""Pipeline runner entry point."""
from __future__ import annotations

from pathlib import Path
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from api.config import get_settings
from api.sources import SourcesConfig, load_sources
from collectors.adzuna import AdzunaCollector
from collectors.ats import AshbyCollector, GreenhouseCollector, LeverCollector
from collectors.base import BaseCollector
from collectors.remotive import RemotiveCollector
from llm.explainer import JobExplainer
from pipeline.graph import build_pipeline_graph
from scorer.base import BaseScorer


def build_default_collectors(
    sources_path: Path | None = None,
    *,
    sources: SourcesConfig | None = None,
) -> list[BaseCollector]:
    """
    Build active collectors from sources.yaml (zero-key ATS & Remotive feeds)
    plus Adzuna only when ADZUNA_APP_ID and ADZUNA_APP_KEY are configured.
    """
    sources = sources or load_sources(sources_path)
    collectors: list[BaseCollector] = []

    if sources.greenhouse:
        boards = sorted(sources.greenhouse, key=lambda b: 0 if b.preferred else 1)
        collectors.append(
            GreenhouseCollector(
                {
                    "boards": boards,
                    "title_keywords": sources.title_keywords,
                    "max_per_board": sources.max_jobs_per_board,
                }
            )
        )
    if sources.lever:
        boards = sorted(sources.lever, key=lambda b: 0 if b.preferred else 1)
        collectors.append(
            LeverCollector(
                {
                    "boards": boards,
                    "title_keywords": sources.title_keywords,
                    "max_per_board": sources.max_jobs_per_board,
                }
            )
        )
    if sources.ashby:
        boards = sorted(sources.ashby, key=lambda b: 0 if b.preferred else 1)
        collectors.append(
            AshbyCollector(
                {
                    "boards": boards,
                    "title_keywords": sources.title_keywords,
                    "max_per_board": sources.max_jobs_per_board,
                }
            )
        )
    if sources.remotive.enabled:
        collectors.append(
            RemotiveCollector(
                {
                    "category": sources.remotive.category,
                    "limit": sources.remotive.limit,
                    "title_keywords": sources.title_keywords,
                }
            )
        )

    settings = get_settings()
    if settings.adzuna_app_id and settings.adzuna_app_key:
        collectors.append(AdzunaCollector())

    return collectors


async def run_pipeline(
    db: AsyncSession,
    *,
    collectors: list[BaseCollector] | None = None,
    scorer: BaseScorer | None = None,
    explainer: JobExplainer | None = None,
    profile_path: Path | None = None,
    sources_path: Path | None = None,
) -> dict[str, Any]:
    """Execute the LangGraph pipeline and return summary counters."""
    graph = build_pipeline_graph()
    sources = load_sources(sources_path)
    active_collectors = (
        collectors if collectors is not None else build_default_collectors(sources=sources)
    )

    result = await graph.ainvoke(
        {
            "db": db,
            "collectors": active_collectors,
            "scorer": scorer or BaseScorer(),
            "explainer": explainer or JobExplainer(),
            "profile_path": profile_path,
            "sources": sources,
            "errors": [],
        }
    )

    return {
        "fetched": result.get("fetched", 0),
        "added": result.get("added", 0),
        "updated": result.get("updated", 0),
        "skipped": result.get("skipped", 0),
        "pruned": result.get("pruned", 0),
        "errors": result.get("errors", []),
    }
