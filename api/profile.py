"""
Profile loader and validator.

Reads profile.yaml from the project root (or the path in PROFILE_PATH env var),
validates it with Pydantic, and returns a ProfileConfig instance.

A schema error raises ProfileValidationError with the field name and message,
so the pipeline can abort with a clear message rather than a stack trace.

Usage:
    from api.profile import load_profile
    profile = load_profile()   # raises ProfileValidationError on bad YAML
"""
from __future__ import annotations

import logging
import os
from functools import lru_cache
from pathlib import Path
from typing import Literal

import yaml
from pydantic import BaseModel, Field, ValidationError, field_validator

logger = logging.getLogger(__name__)

# Evidence levels — used by the scorer to weight skill matches
EvidenceLevel = Literal["production", "project", "coursework", "none"]

# How much each evidence level counts toward a skill match (0.0 – 1.0)
EVIDENCE_WEIGHT: dict[str, float] = {
    "production": 1.0,
    "project": 0.75,
    "coursework": 0.4,
    "none": 0.0,
}


class ProfileValidationError(Exception):
    """Raised when profile.yaml fails validation. Message names the bad field."""


# ── Sub-models ────────────────────────────────────────────────────────────────

class Education(BaseModel):
    degree: str
    institution: str
    graduation_month: int = Field(ge=1, le=12)
    graduation_year: int = Field(ge=2020, le=2035)
    cgpa: float | None = Field(None, ge=0.0)
    cgpa_scale: float = Field(default=10.0, ge=1.0)


class Target(BaseModel):
    role_types: list[str] = Field(min_length=1)
    level: Literal["fresher", "intern", "junior", "mid", "senior"] = "fresher"
    locations: list[str] = Field(default_factory=list)
    domains: list[str] = Field(default_factory=list)
    domains_excluded: list[str] = Field(default_factory=list)
    open_to_relocation: bool = True
    seeking_summer_internship: bool = True
    seeking_graduate_role: bool = False


class Skill(BaseModel):
    name: str = Field(min_length=1)
    evidence: EvidenceLevel

    @property
    def weight(self) -> float:
        return EVIDENCE_WEIGHT[self.evidence]


class Project(BaseModel):
    name: str
    description: str
    tech: list[str] = Field(default_factory=list)
    status: Literal["active", "completed", "ongoing", "paused"] = "completed"


class Experience(BaseModel):
    title: str
    company: str
    type: Literal["internship", "part-time", "full-time", "research"]
    start: str  # YYYY-MM
    end: str | None = None  # YYYY-MM or null
    description: str = ""

    @field_validator("start", "end", mode="before")
    @classmethod
    def validate_month(cls, v: str | None) -> str | None:
        if v is None:
            return v
        import re
        if not re.match(r"^\d{4}-\d{2}$", str(v)):
            raise ValueError("must be YYYY-MM format")
        return str(v)


class ScoringPreferences(BaseModel):
    full_time_years: int = Field(default=0, ge=0)
    internship_months: int = Field(default=0, ge=0)
    priority_skills: list[str] = Field(default_factory=list)
    preferred_families: list[str] = Field(default_factory=list)
    preferred_companies: list[str] = Field(default_factory=list)


# ── Root model ────────────────────────────────────────────────────────────────

class ProfileConfig(BaseModel):
    name: str = Field(min_length=1)
    email: str = ""
    education: Education
    target: Target
    skills: list[Skill] = Field(min_length=1)
    projects: list[Project] = Field(default_factory=list)
    experience: list[Experience] = Field(default_factory=list)
    scoring: ScoringPreferences = Field(default_factory=ScoringPreferences)

    # ── Convenience helpers used by the scorer ────────────────────────────────

    def skill_weight(self, skill_name: str) -> float:
        """
        Return the evidence weight for a skill by name (case-insensitive).
        Returns 0.0 if the skill is not on the profile at all.
        """
        name_lower = skill_name.lower()
        for skill in self.skills:
            if skill.name.lower() == name_lower:
                return skill.weight
        return 0.0

    def has_skill(self, skill_name: str, min_level: EvidenceLevel = "coursework") -> bool:
        """Return True if the skill is on the profile at or above min_level."""
        order = ["none", "coursework", "project", "production"]
        threshold = order.index(min_level)
        name_lower = skill_name.lower()
        for skill in self.skills:
            if skill.name.lower() == name_lower:
                return order.index(skill.evidence) >= threshold
        return False

    def graduation_iso(self) -> str:
        """Return graduation date as YYYY-MM string."""
        return f"{self.education.graduation_year}-{self.education.graduation_month:02d}"

    def total_experience_months(self) -> int:
        """Full-time years converted to months plus internship months."""
        return self.scoring.full_time_years * 12 + self.scoring.internship_months


# ── Loader ────────────────────────────────────────────────────────────────────

def _profile_path() -> Path:
    env_path = os.environ.get("PROFILE_PATH")
    if env_path:
        return Path(env_path)
    # Default: profile.yaml next to the project root (one level up from api/)
    return Path(__file__).parent.parent / "profile.yaml"


def load_profile(path: Path | None = None) -> ProfileConfig:
    """
    Load and validate profile.yaml.

    Raises ProfileValidationError with a plain-English message if:
    - The file does not exist
    - The YAML is malformed
    - Any required field is missing or invalid

    The pipeline should catch this and abort with the message rather than
    letting it propagate as an unhandled exception.
    """
    resolved = path or _profile_path()

    if not resolved.exists():
        raise ProfileValidationError(
            f"Profile file not found: {resolved}\n"
            "Copy profile.example.yaml to profile.yaml and fill in your details."
        )

    try:
        raw = yaml.safe_load(resolved.read_text(encoding="utf-8"))
    except yaml.YAMLError as exc:
        raise ProfileValidationError(f"profile.yaml is not valid YAML: {exc}") from exc

    if not isinstance(raw, dict):
        raise ProfileValidationError(
            "profile.yaml must be a YAML mapping (key: value pairs at the top level)."
        )

    try:
        profile = ProfileConfig.model_validate(raw)
    except ValidationError as exc:
        # Format Pydantic errors into one readable message
        messages = []
        for error in exc.errors():
            field = " → ".join(str(loc) for loc in error["loc"])
            messages.append(f"  {field}: {error['msg']}")
        raise ProfileValidationError(
            "profile.yaml has validation errors:\n" + "\n".join(messages)
        ) from exc

    logger.info(
        "Profile loaded: %s, %d skills, %d projects, %d experience entries",
        profile.name,
        len(profile.skills),
        len(profile.projects),
        len(profile.experience),
    )
    return profile


@lru_cache(maxsize=1)
def get_profile() -> ProfileConfig:
    """
    Cached profile singleton for use inside the API.
    Cache is invalidated by restarting the server.
    For the pipeline, call load_profile() directly to always get a fresh read.
    """
    return load_profile()
