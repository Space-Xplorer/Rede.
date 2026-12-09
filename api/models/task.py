"""
Task ORM model.

Tasks live on a Kanban board (todo / doing / done).
Optionally linked to a job and/or an upskilling goal.

scheduled_for: ISO date the task was pinned to Today. The UI checks this
against the current date — tasks not for today drop off Today automatically.
today flag is derived UI state; the authoritative field is scheduled_for.

completed_at: set when column moves to 'done'. Used for history/profile view.
"""
import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, func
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

    # today = True means show on Today screen for scheduled_for date
    today: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # The date this task was pinned to Today (ISO YYYY-MM-DD).
    # If today=True and scheduled_for < current date → show in Backlog, not Today.
    # If today=True and scheduled_for == current date → show on Today.
    # None means the task is not date-pinned (board only).
    scheduled_for: Mapped[str | None] = mapped_column(String(10))

    # Set when column changes to 'done'. Used for completed-tasks history.
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Optional links
    job_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("jobs.id", ondelete="SET NULL")
    )
    goal_id: Mapped[str | None] = mapped_column(String(100))

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    job: Mapped["Job"] = relationship("Job", lazy="select")  # type: ignore[name-defined]  # noqa: F821
