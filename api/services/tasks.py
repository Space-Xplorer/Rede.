"""Task service — Kanban board logic."""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.task import Task
from api.schemas.task import TaskCreate, TaskUpdate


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
        stmt = stmt.where(Task.today == True)  # noqa: E712
        stmt = stmt.where(Task.column != "done")
    stmt = stmt.order_by(Task.created_at.asc())
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def get_task(db: AsyncSession, task_id: int) -> Task | None:
    return await db.get(Task, task_id)


async def create_task(db: AsyncSession, data: TaskCreate) -> Task:
    task = Task(
        title=data.title,
        category=data.category.value,
        column=data.column.value,
        today=data.today,
        job_id=data.job_id,
        goal_id=data.goal_id,
    )
    db.add(task)
    await db.flush()
    return task


async def update_task(
    db: AsyncSession, task_id: int, data: TaskUpdate
) -> Task | None:
    task = await get_task(db, task_id)
    if not task:
        return None
    updates = data.model_dump(exclude_none=True)
    for field, value in updates.items():
        # Handle enum values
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
    await db.flush()
    return True
