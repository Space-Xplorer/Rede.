"""
Tests for profile.yaml loading and validation (Slice A).

These tests run with no network, no database, and no API server.
They only test the YAML loading and Pydantic validation logic.
"""
from pathlib import Path

import pytest

from api.profile import (
    EVIDENCE_WEIGHT,
    ProfileValidationError,
    load_profile,
)

FIXTURES = Path(__file__).parent / "fixtures"


# ── Valid profile ──────────────────────────────────────────────────────────────

def test_valid_profile_loads():
    profile = load_profile(FIXTURES / "profile_valid.yaml")
    assert profile.name == "Test User"
    assert profile.education.graduation_year == 2027
    assert profile.education.graduation_month == 5
    assert len(profile.skills) == 5
    assert len(profile.projects) == 1
    assert len(profile.experience) == 1


def test_valid_profile_target_fields():
    profile = load_profile(FIXTURES / "profile_valid.yaml")
    assert "SWE" in profile.target.role_types
    assert "AI" in profile.target.role_types
    assert profile.target.level == "fresher"
    assert "Dublin" in profile.target.locations
    assert "embedded systems" in profile.target.domains_excluded


def test_valid_profile_skill_weight():
    profile = load_profile(FIXTURES / "profile_valid.yaml")
    # project evidence → 0.75
    assert profile.skill_weight("Python") == EVIDENCE_WEIGHT["project"]
    # coursework → 0.4
    assert profile.skill_weight("SQL") == EVIDENCE_WEIGHT["coursework"]
    # not on profile → 0.0
    assert profile.skill_weight("Rust") == 0.0


def test_valid_profile_has_skill():
    profile = load_profile(FIXTURES / "profile_valid.yaml")
    assert profile.has_skill("Python", min_level="project") is True
    assert profile.has_skill("Python", min_level="production") is False
    assert profile.has_skill("SQL", min_level="coursework") is True
    assert profile.has_skill("SQL", min_level="project") is False
    assert profile.has_skill("Rust") is False


def test_valid_profile_graduation_iso():
    profile = load_profile(FIXTURES / "profile_valid.yaml")
    assert profile.graduation_iso() == "2027-05"


def test_valid_profile_total_experience_months():
    profile = load_profile(FIXTURES / "profile_valid.yaml")
    # full_time_years=0, internship_months=3 → 3 months total
    assert profile.total_experience_months() == 3


# ── Invalid profiles ───────────────────────────────────────────────────────────

def test_missing_name_raises():
    with pytest.raises(ProfileValidationError) as exc_info:
        load_profile(FIXTURES / "profile_missing_name.yaml")
    msg = str(exc_info.value)
    assert "name" in msg.lower()


def test_bad_graduation_month_raises():
    with pytest.raises(ProfileValidationError) as exc_info:
        load_profile(FIXTURES / "profile_bad_graduation_month.yaml")
    msg = str(exc_info.value)
    # The error message should mention the failing field
    assert "graduation_month" in msg


def test_bad_evidence_level_raises():
    with pytest.raises(ProfileValidationError) as exc_info:
        load_profile(FIXTURES / "profile_bad_evidence.yaml")
    msg = str(exc_info.value)
    # Should mention the skills field or evidence
    assert "evidence" in msg.lower() or "skills" in msg.lower()


def test_missing_file_raises():
    with pytest.raises(ProfileValidationError) as exc_info:
        load_profile(Path("/nonexistent/profile.yaml"))
    assert "not found" in str(exc_info.value).lower()


def test_error_message_names_field():
    """The error message must name the bad field, not just say 'validation error'."""
    with pytest.raises(ProfileValidationError) as exc_info:
        load_profile(FIXTURES / "profile_bad_graduation_month.yaml")
    msg = str(exc_info.value)
    # Must not be a bare "validation error" with no field name
    assert msg != "validation error"
    assert len(msg) > 20
