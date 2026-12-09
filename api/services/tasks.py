"""Task service — Kanban board logic."""
from datetime import date, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.task import Task
from api.schemas.task import TaskCreate, TaskUpdate


def _today_iso() -> str:
    return date.today().isoformat()


async def list_tasks(
    db: AsyncSession,
    *,
    include_demo: bool = False,
    category: str | None = None,
    today_only: bool = False,
) -> list[Task]:
    stmt = select(Task)
    if not include_demo:
        stmt = stmt.where(Task.is_demo == False)  # noqa: E712
    if category:
        stmt = stmt.where(Task.category == category)
    if today_only:
        # Only tasks where today=True, scheduled_for == today, and not done
        today = _today_iso()
        stmt = (
            stmt.where(Task.today == True)  # noqa: E712
            .where(Task.scheduled_for == today)
            .where(Task.column != "done")
        )
    stmt = stmt.order_by(Task.created_at.asc())
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def list_completed(db: AsyncSession, *, days: int = 30) -> list[Task]:
    """Return recently completed tasks for the history view."""
    stmt = (
        select(Task)
        .where(Task.column == "done")
        .where(Task.is_demo == False)  # noqa: E712
        .order_by(Task.completed_at.desc().nulls_last())
        .limit(days * 10)  # rough cap
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def get_task(db: AsyncSession, task_id: int) -> Task | None:
    return await db.get(Task, task_id)


async def create_task(db: AsyncSession, data: TaskCreate) -> Task:
    # Auto-set scheduled_for to today when pinning to Today without a date
    scheduled_for = data.scheduled_for
    if data.today and not scheduled_for:
        scheduled_for = _today_iso()

    task = Task(
        title=data.title,
        category=data.category.value,
        column=data.column.value,
        today=data.today,
        scheduled_for=scheduled_for,
        job_id=data.job_id,
        goal_id=data.goal_id,
    )
    db.add(task)
    await db.flush()
    return task


async def update_task(db: AsyncSession, task_id: int, data: TaskUpdate) -> Task | None:
    task = await get_task(db, task_id)
    if not task:
        return None

    updates = data.model_dump(exclude_none=True)

    # When moving to done, record completed_at
    if updates.get("column") == "done" and task.column != "done":
        task.completed_at = datetime.utcnow()

    # When moving away from done, clear completed_at
    if "column" in updates and updates["column"] != "done" and task.column == "done":
        task.completed_at = None

    # When pinning to today without a date, set scheduled_for
    if updates.get("today") is True and not task.scheduled_for and "scheduled_for" not in updates:
        task.scheduled_for = _today_iso()

    for field, value in updates.items():
        if field == "column" and value:
            value = value.value if hasattr(value, "value") else value
        if field == "category" and value:
            value = value.value if hasattr(value, "value") else value
        setattr(task, field, value)

    return task


async def delete_task(db: AsyncSession, task_id: int) -> bool:
    task = await get_task(db, task_id)
    if not task:
        return False
    await db.delete(task)
    return True
