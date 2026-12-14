"""Habits router — weekly grid (Done / Missed / Paused / Open) and streak tracking."""
from __future__ import annotations

from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from api.database import get_db
from api.models.habit import Habit, HabitLog, HabitStatus

router = APIRouter()


class HabitCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)


class HabitLogUpdate(BaseModel):
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    status: HabitStatus


class HabitResponse(BaseModel):
    id: int
    title: str
    days: dict[str, str]  # date -> status
    streak: int | None
    streak_withheld: bool


def _last_7_dates() -> list[str]:
    today = date.today()
    return [(today - timedelta(days=offset)).isoformat() for offset in range(6, -1, -1)]


def _to_response(habit: Habit, week_dates: list[str]) -> HabitResponse:
    log_map = {
        log.date: (log.status.value if hasattr(log.status, "value") else str(log.status))
        for log in habit.logs
    }
    days = {d: log_map.get(d, "open") for d in week_dates}
    has_paused = any(v == "paused" for v in days.values())

    if has_paused:
        streak: int | None = None
        withheld = True
    else:
        count = 0
        for d in reversed(week_dates):
            if days[d] == "done":
                count += 1
            elif d == week_dates[-1] and days[d] == "open":
                continue
            else:
                break
        streak = count
        withheld = False

    return HabitResponse(
        id=habit.id,
        title=habit.title,
        days=days,
        streak=streak,
        streak_withheld=withheld,
    )


@router.get("", response_model=list[HabitResponse], summary="List habits with 7-day grid")
async def list_habits(db: AsyncSession = Depends(get_db)):
    week = _last_7_dates()
    rows = (
        await db.execute(
            select(Habit).options(selectinload(Habit.logs)).order_by(Habit.created_at.asc())
        )
    ).scalars().all()
    return [_to_response(h, week) for h in rows]


@router.post("", response_model=HabitResponse, status_code=201, summary="Create a habit")
async def create_habit(data: HabitCreate, db: AsyncSession = Depends(get_db)):
    habit = Habit(title=data.title.strip())
    db.add(habit)
    await db.flush()
    await db.refresh(habit, ["logs"])
    return _to_response(habit, _last_7_dates())


@router.put("/{habit_id}/log", response_model=HabitResponse, summary="Set habit status for a date")
async def log_habit(
    habit_id: int,
    data: HabitLogUpdate,
    db: AsyncSession = Depends(get_db),
):
    habit = (
        await db.execute(
            select(Habit).where(Habit.id == habit_id).options(selectinload(Habit.logs))
        )
    ).scalar_one_or_none()
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")

    existing = next((log for log in habit.logs if log.date == data.date), None)
    if existing:
        existing.status = data.status.value
    else:
        db.add(HabitLog(habit_id=habit_id, date=data.date, status=data.status.value))

    await db.flush()
    await db.refresh(habit, ["logs"])
    return _to_response(habit, _last_7_dates())


@router.delete("/{habit_id}", status_code=204, summary="Delete a habit")
async def delete_habit(habit_id: int, db: AsyncSession = Depends(get_db)):
    habit = await db.get(Habit, habit_id)
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    await db.delete(habit)
    await db.flush()
