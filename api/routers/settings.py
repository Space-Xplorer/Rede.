"""Settings & Sources router — editable sources.yaml, status, JSON export, and cleanup."""
from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import yaml
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.config import get_settings
from api.database import get_db
from api.models.application import Application
from api.models.job import Job
from api.models.task import Task
from api.services.jobs import delete_untracked_fetched_jobs
from api.sources import SourcesConfig, _sources_path, load_sources

router = APIRouter()


class SettingsStatusResponse(BaseModel):
    groq_configured: bool
    groq_primary_model: str
    adzuna_configured: bool
    mcp_enabled: bool
    jobs_count: int
    applications_count: int
    tasks_count: int


@router.get("/status", response_model=SettingsStatusResponse, summary="Get workspace status")
async def get_status(db: AsyncSession = Depends(get_db)):
    s = get_settings()
    jobs_count = len((await db.execute(select(Job.id))).all())
    apps_count = len((await db.execute(select(Application.id))).all())
    tasks_count = len((await db.execute(select(Task.id))).all())
    return SettingsStatusResponse(
        groq_configured=bool(s.groq_api_key),
        groq_primary_model=s.groq_primary_model,
        adzuna_configured=bool(s.adzuna_app_id and s.adzuna_app_key),
        mcp_enabled=s.mcp_enabled,
        jobs_count=jobs_count,
        applications_count=apps_count,
        tasks_count=tasks_count,
    )


@router.get("/sources", response_model=SourcesConfig, summary="Read sources.yaml watchlist")
async def get_sources_config():
    return load_sources()


@router.put("/sources", response_model=SourcesConfig, summary="Update sources.yaml watchlist")
async def update_sources_config(config: SourcesConfig):
    target = _sources_path()
    target.write_text(
        yaml.safe_dump(config.model_dump(mode="json"), sort_keys=False, allow_unicode=True),
        encoding="utf-8",
    )
    return config


@router.get("/export", summary="Export all local jobs, applications, and tasks as JSON")
async def export_json(db: AsyncSession = Depends(get_db)) -> dict[str, Any]:
    jobs = (await db.execute(select(Job))).scalars().all()
    apps = (await db.execute(select(Application))).scalars().all()
    tasks = (await db.execute(select(Task))).scalars().all()

    return {
        "exported_at": datetime.now(UTC).isoformat(),
        "jobs": [
            {
                "id": j.id,
                "company": j.company,
                "title": j.title,
                "location": j.location,
                "family": str(j.family),
                "level": str(j.level),
                "score": j.score,
                "eligibility": str(j.eligibility),
                "stipend": j.stipend,
                "source_url": j.source_url,
                "source_label": j.source_label,
                "posted_at": j.posted_at,
                "deadline": j.deadline,
                "is_pasted": j.is_pasted,
            }
            for j in jobs
        ],
        "applications": [
            {
                "id": a.id,
                "job_id": a.job_id,
                "status": str(a.status),
                "follow_up_date": a.follow_up_date,
                "note": a.note,
                "rating_stars": a.rating_stars,
                "rating_reason": a.rating_reason,
            }
            for a in apps
        ],
        "tasks": [
            {
                "id": t.id,
                "title": t.title,
                "category": str(t.category),
                "column": str(t.column),
                "today": t.today,
                "scheduled_for": t.scheduled_for,
                "completed_at": t.completed_at,
                "job_id": t.job_id,
                "goal_id": t.goal_id,
            }
            for t in tasks
        ],
    }


@router.post("/clear-untracked", summary="Delete untracked fetched jobs (keeps saved/pasted)")
async def clear_untracked_jobs(db: AsyncSession = Depends(get_db)) -> dict[str, int]:
    deleted = await delete_untracked_fetched_jobs(db)
    return {"deleted": deleted}
