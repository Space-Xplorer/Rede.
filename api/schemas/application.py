"""Pydantic schemas for Application endpoints."""
from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from api.models.application import ApplicationStatus


class ApplicationCreate(BaseModel):
    job_id: int
    status: ApplicationStatus = ApplicationStatus.saved
    follow_up_date: str | None = None
    note: str | None = None
    rating_stars: int | None = Field(None, ge=1, le=5)
    rating_reason: str | None = None

    @field_validator("follow_up_date")
    @classmethod
    def validate_date(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return None
        import re
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", v):
            raise ValueError("follow_up_date must be YYYY-MM-DD or null")
        return v


class ApplicationUpdate(BaseModel):
    status: ApplicationStatus | None = None
    follow_up_date: str | None = None
    note: str | None = None
    rating_stars: int | None = Field(None, ge=1, le=5)
    rating_reason: str | None = None

    @field_validator("follow_up_date")
    @classmethod
    def validate_date(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return None
        import re
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", v):
            raise ValueError("follow_up_date must be YYYY-MM-DD or null")
        return v


class ApplicationResponse(BaseModel):
    id: int
    job_id: int
    status: str
    follow_up_date: str | None
    note: str | None
    rating_stars: int | None
    rating_reason: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
