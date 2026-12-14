"""Tests for deterministic BaseScorer (Slice C / MAT-01)."""
from datetime import UTC, datetime, timedelta
from pathlib import Path

from api.models.job import EligibilityState, JobFamily, JobLevel
from api.profile import load_profile
from api.schemas.job import JobCreate
from scorer.base import BaseScorer

FIXTURE_PROFILE = Path(__file__).parent / "fixtures" / "profile_valid.yaml"


def _profile():
    return load_profile(FIXTURE_PROFILE)


def test_scorer_orders_intern_above_junior_above_senior_and_direction_mismatch():
    profile = _profile()
    scorer = BaseScorer()

    intern_match = JobCreate(
        company="GoodAI",
        title="Software & AI Engineering Intern",
        location="Dublin",
        family=JobFamily.ai,
        level=JobLevel.intern,
        jd_text=(
            "Currently enrolled 2027 undergraduate student. "
            "Build Python, FastAPI, React, and PostgreSQL tools for backend AI."
        ),
    )

    junior_stretch = JobCreate(
        company="MidCo",
        title="Junior Software Developer",
        location="Bengaluru",
        family=JobFamily.swe,
        level=JobLevel.unknown,
        jd_text="1-2 years experience with Python and React.",
    )

    direction_mismatch = JobCreate(
        company="ChipForge",
        title="Embedded Firmware Intern",
        location="Bengaluru",
        family=JobFamily.other,
        level=JobLevel.intern,
        jd_text="Embedded systems and firmware development in C++.",
    )

    senior_role = JobCreate(
        company="MegaCorp",
        title="Senior Principal Software Engineer",
        location="Bengaluru",
        family=JobFamily.swe,
        level=JobLevel.senior,
        jd_text="6+ years experience required in distributed systems.",
    )

    s_intern = scorer.score(intern_match, profile)
    s_junior = scorer.score(junior_stretch, profile)
    s_dir = scorer.score(direction_mismatch, profile)
    s_senior = scorer.score(senior_role, profile)

    assert s_intern.score > s_junior.score > s_senior.score
    assert s_intern.score > s_dir.score
    assert s_intern.eligibility == EligibilityState.clear
    assert s_senior.eligibility == EligibilityState.mismatch
    assert len(s_intern.breakdown) == 5


def test_scorer_marks_missing_eligibility_as_needs_checking():
    profile = _profile()
    scorer = BaseScorer()

    unclear_job = JobCreate(
        company="Saffron",
        title="Backend Developer Intern",
        family=JobFamily.swe,
        level=JobLevel.intern,
        jd_text="Work with Python and Docker on APIs.",
    )
    res = scorer.score(unclear_job, profile)
    assert res.eligibility == EligibilityState.needs_checking
    assert res.eligibility_label == "Needs checking"


def test_scorer_records_skill_gaps():
    profile = _profile()
    scorer = BaseScorer()

    gap_job = JobCreate(
        company="CloudCo",
        title="Backend Intern",
        family=JobFamily.swe,
        level=JobLevel.intern,
        jd_text="Requires Python, Kubernetes, and Rust.",
    )
    res = scorer.score(gap_job, profile)
    gap_skills = {g.skill.lower() for g in res.gaps}
    assert "kubernetes" in gap_skills
    assert "rust" in gap_skills
    assert "python" not in gap_skills


def test_scorer_penalises_rnd_experience_and_foreign_location():
    profile = _profile()
    scorer = BaseScorer()

    rnd_us_job = JobCreate(
        company="LabCo",
        title="Applied Science Specialist",
        location="North America",
        family=JobFamily.ai,
        level=JobLevel.unknown,
        jd_text=(
            "Minimum qualifications: Deep expertise and hands-on R&D or industry experience "
            "in mechanical engineering or applied physics. Annual Salary: $320,000 - $405,000 USD."
        ),
    )
    res = scorer.score(rnd_us_job, profile)
    assert res.score < 50
    assert res.eligibility == EligibilityState.mismatch


def test_scorer_boosts_recent_postings_above_old_postings():
    profile = _profile()
    scorer = BaseScorer()
    now = datetime.now(UTC)

    fresh_job = JobCreate(
        company="FreshCo",
        title="Backend Intern",
        location="Dublin",
        family=JobFamily.swe,
        level=JobLevel.intern,
        posted_at=(now - timedelta(hours=6)).isoformat(),
        jd_text="Work with Python and FastAPI.",
    )
    old_job = JobCreate(
        company="OldCo",
        title="Backend Intern",
        location="Dublin",
        family=JobFamily.swe,
        level=JobLevel.intern,
        posted_at=(now - timedelta(days=45)).isoformat(),
        jd_text="Work with Python and FastAPI.",
    )

    s_fresh = scorer.score(fresh_job, profile)
    s_old = scorer.score(old_job, profile)
    assert s_fresh.score > s_old.score
    assert any(r.label == "Recency" for r in s_fresh.breakdown)


def test_scorer_penalises_remote_with_foreign_travel():
    profile = _profile()
    scorer = BaseScorer()

    remote_ok = JobCreate(
        company="RemoteCo",
        title="Backend Intern",
        location="Remote",
        family=JobFamily.swe,
        level=JobLevel.intern,
        jd_text="Build Python and FastAPI services.",
    )
    remote_travel = JobCreate(
        company="TravelCo",
        title="Backend Intern",
        location="Remote-friendly but travel to US locations",
        family=JobFamily.swe,
        level=JobLevel.intern,
        jd_text="Build Python and FastAPI services.",
    )

    s_ok = scorer.score(remote_ok, profile)
    s_travel = scorer.score(remote_travel, profile)
    assert s_travel.score < s_ok.score - 10
    assert s_travel.eligibility_label == "Travel / Location check"

