"""Pipeline router — triggers LangGraph collection, scoring, and explanation."""
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from api.database import AsyncSession, get_db
from pipeline.run import run_pipeline

router = APIRouter()


class PipelineRefreshResponse(BaseModel):
    fetched: int
    added: int
    updated: int
    skipped: int
    pruned: int = 0
    errors: list[str]


@router.post(
    "/refresh",
    response_model=PipelineRefreshResponse,
    summary="Run the LangGraph discovery, scoring, and explanation pipeline",
)
async def refresh_pipeline(db: AsyncSession = Depends(get_db)):
    return await run_pipeline(db)
