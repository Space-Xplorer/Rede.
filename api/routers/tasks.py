"""Tasks router — Kanban board."""
from fastapi import APIRouter, Depends, HTTPException, Query

from api.database import AsyncSession, get_db
from api.schemas.task import TaskCreate, TaskResponse, TaskUpdate
from api.services import tasks as task_service

router = APIRouter()


@router.get("", response_model=list[TaskResponse], summary="List tasks")
async def list_tasks(
    category: str | None = Query(None),
    today_only: bool = Query(False),
    include_demo: bool = Query(False),
    db: AsyncSession = Depends(get_db),
):
    return await task_service.list_tasks(
        db, category=category, today_only=today_only, include_demo=include_demo
    )


@router.get("/completed", response_model=list[TaskResponse], summary="Completed task history")
async def list_completed(
    days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
):
    """Returns recently completed tasks for the profile history view."""
    return await task_service.list_completed(db, days=days)


@router.get("/{task_id}", response_model=TaskResponse, summary="Get a task")
async def get_task(task_id: int, db: AsyncSession = Depends(get_db)):
    task = await task_service.get_task(db, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("", response_model=TaskResponse, status_code=201, summary="Create a task")
async def create_task(data: TaskCreate, db: AsyncSession = Depends(get_db)):
    return await task_service.create_task(db, data)


@router.patch("/{task_id}", response_model=TaskResponse, summary="Update a task")
async def update_task(
    task_id: int, data: TaskUpdate, db: AsyncSession = Depends(get_db)
):
    task = await task_service.update_task(db, task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/{task_id}", status_code=204, summary="Delete a task")
async def delete_task(task_id: int, db: AsyncSession = Depends(get_db)):
    deleted = await task_service.delete_task(db, task_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Task not found")
