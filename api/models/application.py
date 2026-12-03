"""
Application ORM model.

Tracks the manual pipeline stage for a job.
One application per job (enforced at the service layer).
Absence of a row means "not tracked".
"""
import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.database import Base


class ApplicationStatus(str, enum.Enum):
    saved = "saved"
    applied = "applied"
    interview = "interview"
    offer = "offer"
    rejected = "rejected"


class Application(Base):
    __tablename__ = "applications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    job_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, unique=True
    )

    status: Mapped[str] = mapped_column(
        Enum(ApplicationStatus), nullable=False, default=ApplicationStatus.saved
    )

    follow_up_date: Mapped[str | None] = mapped_column(String(10))  # ISO date
    note: Mapped[str | None] = mapped_column(Text)

    # Personal star rating (1–5, None if not set)
    rating_stars: Mapped[int | None] = mapped_column(Integer)
    rating_reason: Mapped[str | None] = mapped_column(Text)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationship (lazy by default; use selectinload in queries for performance)
    job: Mapped["Job"] = relationship("Job", lazy="select")  # type: ignore[name-defined]  # noqa: F821
