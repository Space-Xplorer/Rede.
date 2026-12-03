"""Pydantic schemas for Job endpoints."""
from datetime import datetime

from pydantic import BaseModel, Field, HttpUrl, field_validator

from api.models.job import EligibilityState, JobFamily, JobLevel


class BreakdownRow(BaseModel):
    label: str
    mark: str
    text: str


class GapRow(BaseModel):
    skill: str
    ask: str
    reading: str
    detail: str


# ── Create ─────────────────────────────────────────────────────────────────────

class JobCreate(BaseModel):
    company: str = Field(..., min_length=1, max_length=255)
    title: str = Field(..., min_length=1, max_length=255)
    location: str | None = Field(None, max_length=255)
    season: str | None = Field(None, max_length=100)
    family: JobFamily = JobFamily.other
    level: JobLevel = JobLevel.unknown
    level_label: str | None = None
    # Source URL — always stored and displayed; never fetched automatically
    source_url: str | None = None
    source_label: str | None = None
    jd_text: str | None = None
    deadline: str | None = None   # YYYY-MM-DD
    deadline_note: str | None = None
    stipend: str | None = None
    eligibility: EligibilityState = EligibilityState.needs_checking
    eligibility_label: str | None = None

    @field_validator("deadline")
    @classmethod
    def validate_deadline(cls, v: str | None) -> str | None:
        if v is None:
            return v
        import re
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", v):
            raise ValueError("deadline must be YYYY-MM-DD or null")
        return v


# ── Update (all fields optional — PATCH semantics) ─────────────────────────────

class JobUpdate(BaseModel):
    company: str | None = Field(None, min_length=1, max_length=255)
    title: str | None = Field(None, min_length=1, max_length=255)
    location: str | None = None
    season: str | None = None
    family: JobFamily | None = None
    level: JobLevel | None = None
    level_label: str | None = None
    source_url: str | None = None
    source_label: str | None = None
    jd_text: str | None = None
    deadline: str | None = None
    deadline_note: str | None = None
    stipend: str | None = None
    eligibility: EligibilityState | None = None
    eligibility_label: str | None = None


# ── Response ───────────────────────────────────────────────────────────────────

class JobResponse(BaseModel):
    id: int
    company: str
    title: str
    location: str | None
    season: str | None
    family: str
    level: str
    level_label: str | None
    score: int | None
    card_reason: str | None
    breakdown: list[BreakdownRow]
    gaps: list[GapRow]
    eligibility: str
    eligibility_label: str | None
    deadline: str | None
    deadline_note: str | None
    stipend: str | None
    source_url: str | None
    source_label: str | None
    jd_text: str | None
    applicant_metric_state: str | None
    applicant_metric_text: str | None
    is_pasted: bool
    is_demo: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class JobListItem(BaseModel):
    """Lightweight shape for list views — no JD text."""
    id: int
    company: str
    title: str
    location: str | None
    season: str | None
    family: str
    level: str
    level_label: str | None
    score: int | None
    card_reason: str | None
    eligibility: str
    eligibility_label: str | None
    deadline: str | None
    is_pasted: bool
    is_demo: bool

    model_config = {"from_attributes": True}
