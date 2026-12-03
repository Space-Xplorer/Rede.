"""Pydantic schemas for Task endpoints."""
from datetime import datetime

from pydantic import BaseModel, Field

from api.models.task import TaskCategory, TaskColumn


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    category: TaskCategory = TaskCategory.admin
    column: TaskColumn = TaskColumn.todo
    today: bool = False
    job_id: int | None = None
    goal_id: str | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=500)
    category: TaskCategory | None = None
    column: TaskColumn | None = None
    today: bool | None = None
    job_id: int | None = None
    goal_id: str | None = None


class TaskResponse(BaseModel):
    id: int
    title: str
    category: str
    column: str
    today: bool
    job_id: int | None
    goal_id: str | None
    is_demo: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
