"""Pydantic schemas for Task endpoints."""
from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from api.models.task import TaskCategory, TaskColumn


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    category: TaskCategory = TaskCategory.admin
    column: TaskColumn = TaskColumn.todo
    today: bool = False
    # Date to pin this task to Today (YYYY-MM-DD).
    # If today=True and no scheduled_for given, the API sets it to today's date.
    scheduled_for: str | None = None
    job_id: int | None = None
    goal_id: str | None = None

    @field_validator("scheduled_for")
    @classmethod
    def validate_date(cls, v: str | None) -> str | None:
        if v is None:
            return v
        import re
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", v):
            raise ValueError("scheduled_for must be YYYY-MM-DD or null")
        return v


class TaskUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=500)
    category: TaskCategory | None = None
    column: TaskColumn | None = None
    today: bool | None = None
    scheduled_for: str | None = None
    job_id: int | None = None
    goal_id: str | None = None

    @field_validator("scheduled_for")
    @classmethod
    def validate_date(cls, v: str | None) -> str | None:
        if v is None:
            return v
        import re
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", v):
            raise ValueError("scheduled_for must be YYYY-MM-DD or null")
        return v


class TaskResponse(BaseModel):
    id: int
    title: str
    category: str
    column: str
    today: bool
    scheduled_for: str | None
    completed_at: datetime | None
    job_id: int | None
    goal_id: str | None
    is_demo: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
