"""
Job ORM model.

A job is any opportunity: pasted manually, fetched from a source, or imported.
score and breakdown are nullable — pasted jobs have no score until a scorer runs.
source_url is always stored and displayed; never silently fetched.
"""
import enum
import json
from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, Enum, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from api.database import Base


class EligibilityState(str, enum.Enum):
    clear = "clear"
    needs_checking = "needs-checking"
    mismatch = "mismatch"


class JobFamily(str, enum.Enum):
    swe = "SWE"
    ai = "AI"
    other = "Other"


class JobLevel(str, enum.Enum):
    intern = "intern"
    senior = "senior"
    unknown = "unknown"


class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    # Identity
    company: Mapped[str] = mapped_column(String(255), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    location: Mapped[str | None] = mapped_column(String(255))
    season: Mapped[str | None] = mapped_column(String(100))

    # Classification
    family: Mapped[str] = mapped_column(
        Enum(JobFamily), nullable=False, default=JobFamily.other
    )
    level: Mapped[str] = mapped_column(
        Enum(JobLevel), nullable=False, default=JobLevel.unknown
    )
    level_label: Mapped[str | None] = mapped_column(String(100))

    # Scoring (nullable — no score until scorer runs)
    score: Mapped[int | None] = mapped_column(Integer)
    card_reason: Mapped[str | None] = mapped_column(Text)

    # Breakdown and gaps stored as JSON text (SQLite has no native JSON column,
    # but SQLAlchemy's JSON type works with SQLite too via TEXT)
    breakdown_json: Mapped[str | None] = mapped_column(Text)  # JSON array
    gaps_json: Mapped[str | None] = mapped_column(Text)       # JSON array

    # Eligibility
    eligibility: Mapped[str] = mapped_column(
        Enum(EligibilityState), nullable=False, default=EligibilityState.needs_checking
    )
    eligibility_label: Mapped[str | None] = mapped_column(String(100))

    # Deadline & posting recency
    deadline: Mapped[str | None] = mapped_column(String(10))  # ISO date YYYY-MM-DD
    deadline_note: Mapped[str | None] = mapped_column(Text)
    posted_at: Mapped[str | None] = mapped_column(String(32))  # ISO timestamp/date

    # Stipend / compensation
    stipend: Mapped[str | None] = mapped_column(String(255))

    # Source
    source_url: Mapped[str | None] = mapped_column(Text)
    source_label: Mapped[str | None] = mapped_column(String(255))

    # Full JD text (pasted or fetched)
    jd_text: Mapped[str | None] = mapped_column(Text)

    # Applicant metric (from source, e.g. apply-clicks)
    applicant_metric_state: Mapped[str | None] = mapped_column(String(50))
    applicant_metric_text: Mapped[str | None] = mapped_column(Text)

    # Origin flag
    is_pasted: Mapped[bool] = mapped_column(default=False)
    is_demo: Mapped[bool] = mapped_column(default=False)  # demo seed rows

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    @property
    def breakdown(self) -> list[dict[str, Any]]:
        if not self.breakdown_json:
            return []
        return json.loads(self.breakdown_json)

    @property
    def gaps(self) -> list[dict[str, Any]]:
        if not self.gaps_json:
            return []
        return json.loads(self.gaps_json)
