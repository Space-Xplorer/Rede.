"""
Task ORM model.

Tasks live on a Kanban board (todo / doing / done).
Optionally linked to a job and/or an upskilling goal.
today flag = show on Today screen (not "due today" — user-controlled).
"""
import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.database import Base


class TaskColumn(str, enum.Enum):
    todo = "todo"
    doing = "doing"
    done = "done"


class TaskCategory(str, enum.Enum):
    applications = "Applications"
    learning = "Learning"
    projects = "Projects"
    admin = "Admin"


class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    title: Mapped[str] = mapped_column(String(500), nullable=False)
    category: Mapped[str] = mapped_column(
        Enum(TaskCategory), nullable=False, default=TaskCategory.admin
    )
    column: Mapped[str] = mapped_column(
        Enum(TaskColumn), nullable=False, default=TaskColumn.todo
    )

    # Flags
    today: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Optional links
    job_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("jobs.id", ondelete="SET NULL")
    )
    goal_id: Mapped[str | None] = mapped_column(String(100))  # future Goals table key

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationship
    job: Mapped["Job"] = relationship("Job", lazy="select")  # type: ignore[name-defined]  # noqa: F821
