"""Bounded agent router — on-demand LangGraph day-planning assistant (SYS-05 / MAT-04)."""
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from agent.graph import build_day_planner_graph
from api.database import AsyncSession, get_db

router = APIRouter()


class PlanDayRequest(BaseModel):
    user_note: str = Field(default="", max_length=500)


class PlanDayResponse(BaseModel):
    plan: str
    used_llm: bool
    tasks_count: int
    jobs_count: int
    followups_count: int


@router.post(
    "/plan-day",
    response_model=PlanDayResponse,
    summary="Generate an on-demand daily action plan using read-only workspace context",
)
async def plan_day(
    body: PlanDayRequest | None = None,
    db: AsyncSession = Depends(get_db),
):
    graph = build_day_planner_graph()
    res = await graph.ainvoke(
        {
            "db": db,
            "user_note": body.user_note if body else "",
        }
    )
    return PlanDayResponse(
        plan=res.get("plan", ""),
        used_llm=bool(res.get("used_llm", False)),
        tasks_count=len(res.get("tasks_summary") or []),
        jobs_count=len(res.get("jobs_summary") or []),
        followups_count=len(res.get("followups_summary") or []),
    )
