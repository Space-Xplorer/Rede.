"""
Deterministic 4-dimension base scorer (MAT-01).

Compares a Job (or JobCreate) against ProfileConfig across:
  1. Experience band (checks years, seniority, and R&D / PhD / industry experience)
  2. Skill evidence
  3. Career direction (checks target domains, excluded domains, non-SWE disciplines, preferred companies)
  4. Eligibility & Location (actively penalises out-of-region locations)

Weights and penalties are loaded from scorer_config.yaml.
Never calls an LLM — output is 100% reproducible for the same inputs.
"""
from __future__ import annotations

import re
from datetime import UTC, datetime
from functools import lru_cache
from pathlib import Path

import yaml
from pydantic import BaseModel, Field

from api.models.job import EligibilityState, Job
from api.profile import ProfileConfig
from api.schemas.job import BreakdownRow, GapRow, JobCreate

_KNOWN_SKILLS = (
    "python",
    "typescript",
    "javascript",
    "react",
    "fastapi",
    "django",
    "flask",
    "node.js",
    "nodejs",
    "sql",
    "postgresql",
    "postgres",
    "sqlite",
    "docker",
    "kubernetes",
    "git",
    "linux",
    "pytorch",
    "tensorflow",
    "scikit-learn",
    "langchain",
    "langgraph",
    "llm",
    "rag",
    "c++",
    "java",
    "go",
    "rust",
    "aws",
    "gcp",
)

_RND_EXPERIENCE_PHRASES = (
    "deep expertise",
    "hands-on r&d",
    "industry experience",
    "proven track record",
    "phd",
    "doctorate",
)

_NON_SOFTWARE_DISCIPLINES = (
    "mechanical engineering",
    "electrical engineering",
    "chemical engineering",
    "aerospace",
    "structural engineering",
    "manufacturing engineering",
    "applied physics",
    "computational simulation",
)

_FOREIGN_LOCATION_MARKERS = (
    "north america",
    "united states",
    "usa",
    "u.s.",
    "san francisco",
    "new york",
    "seattle",
    "austin",
    "boston",
    "europe",
    "uk",
    "london",
    "berlin",
    "canada",
    "americas",
    "latam",
)


class ScorerConfig(BaseModel):
    weights: dict[str, int] = Field(
        default_factory=lambda: {
            "experience_band": 30,
            "skill_evidence": 35,
            "career_direction": 20,
            "eligibility": 15,
        }
    )
    experience_penalties: dict[str, float] = Field(
        default_factory=lambda: {
            "intern_or_fresher": 0.0,
            "junior_0_2_years": 0.25,
            "mid_3_4_years": 0.65,
            "senior_5_plus_years": 1.0,
        }
    )
    direction: dict[str, float] = Field(
        default_factory=lambda: {
            "excluded_domain_penalty": 0.85,
            "matching_domain_bonus": 1.0,
            "neutral_ratio": 0.5,
        }
    )


@lru_cache(maxsize=1)
def load_scorer_config(path: Path | None = None) -> ScorerConfig:
    resolved = path or (Path(__file__).parent.parent / "scorer_config.yaml")
    if not resolved.exists():
        return ScorerConfig()
    raw = yaml.safe_load(resolved.read_text(encoding="utf-8")) or {}
    return ScorerConfig.model_validate(raw)


class ScoreResult(BaseModel):
    score: int = Field(ge=0, le=100)
    breakdown: list[BreakdownRow]
    gaps: list[GapRow]
    eligibility: EligibilityState
    eligibility_label: str
    card_reason: str


def _job_text(job: Job | JobCreate) -> tuple[str, str, str]:
    title = (job.title or "").strip()
    jd = (job.jd_text or "").strip()
    location = (job.location or "").strip()
    return title, jd, location


def _extract_required_years(text: str) -> int | None:
    matches = re.findall(r"\b(\d+)\s*(?:\+|to\s*\d+|-\s*\d+)?\s*(?:years|yrs)\b", text.lower())
    if not matches:
        return None
    return max(int(m) for m in matches)


@lru_cache(maxsize=16)
def _compiled_skill_pattern(profile_skill_names: tuple[str, ...]) -> tuple[re.Pattern[str], dict[str, str]]:
    """Compile a single regex matching all profile + known skills in one pass."""
    canonical: dict[str, str] = {}
    for name in list(profile_skill_names) + list(_KNOWN_SKILLS):
        key = name.lower()
        if key not in canonical:
            canonical[key] = name
    # Sort longest-first so multi-word/longer tokens (e.g. c++, node.js) match before prefixes
    alts = sorted(canonical.keys(), key=len, reverse=True)
    pattern = re.compile(
        r"(?<![a-z0-9])(" + "|".join(re.escape(k) for k in alts) + r")(?![a-z0-9])"
    )
    return pattern, canonical


def _extract_skills(text: str, profile: ProfileConfig) -> list[str]:
    text_l = f" {text.lower()} "
    pattern, canonical = _compiled_skill_pattern(tuple(s.name for s in profile.skills))
    candidates: list[str] = []
    seen: set[str] = set()
    for m in pattern.finditer(text_l):
        key = m.group(1)
        if key not in seen:
            seen.add(key)
            candidates.append(canonical[key])
    return candidates


_LOCATION_ALIASES = {
    "bengaluru": "bangalore",
    "bangalore": "bengaluru",
    "gurugram": "gurgaon",
    "gurgaon": "gurugram",
}


_TRAVEL_OR_RESTRICTED_PATTERNS = (
    r"\btravel\s+to\s+(?:us|u\.s\.|united states|europe|uk|canada)\b",
    r"\b(?:occasional|frequent|international|domestic)?\s*travel\s+(?:required|expected)\b",
    r"\b\d{1,2}%\s*travel\b",
    r"\bmust\s+be\s+(?:located|based)\s+in\s+(?:the\s+)?(?:us|u\.s\.|united states|europe|uk)\b",
)


def _location_matches(location: str, jd_text: str, profile: ProfileConfig) -> tuple[str, str]:
    """Return ('match' | 'travel_risk' | 'mismatch' | 'unknown', note)."""
    loc_l = (location or "").lower()
    jd_l = (jd_text or "").lower()
    targets = [t.lower() for t in profile.target.locations]
    expanded_targets = set(targets)
    for t in targets:
        if t in _LOCATION_ALIASES:
            expanded_targets.add(_LOCATION_ALIASES[t])

    has_foreign_target = any(marker in " ".join(targets) for marker in _FOREIGN_LOCATION_MARKERS)

    # Catch "Remote-friendly but travel to US locations" or explicit travel requirements first
    combined_loc = f"{loc_l} {jd_l}"
    if not has_foreign_target and (
        ("travel" in loc_l and any(m in loc_l for m in _FOREIGN_LOCATION_MARKERS))
        or any(re.search(pat, combined_loc) for pat in _TRAVEL_OR_RESTRICTED_PATTERNS)
    ):
        return (
            "travel_risk",
            f"Requires travel or presence outside target region ({location or 'see JD'}).",
        )

    if not location:
        return "unknown", "Location not specified."

    if any(t in loc_l for t in expanded_targets if t != "remote"):
        return "match", f"Location ({location}) matches target preferences."

    if not has_foreign_target and any(marker in loc_l for marker in _FOREIGN_LOCATION_MARKERS):
        return (
            "mismatch",
            f"Location ({location}) is outside target locations ({', '.join(profile.target.locations[:3])}).",
        )

    if ("worldwide" in loc_l or "anywhere" in loc_l or loc_l.strip() == "remote") and (
        "remote" in expanded_targets or profile.target.open_to_relocation
    ):
        return "match", f"Remote location ({location}) fits preferences."

    if "remote" in loc_l and "remote" in expanded_targets:
        return "match", f"Remote location ({location}) fits preferences."

    return "unknown", f"Check location fit ({location})."


def _recency_boost(posted_at: str | None) -> tuple[int, str, str]:
    """Return (score_delta, mark, human_note) based on posting age."""
    if not posted_at:
        return 0, "unknown", "Posting date not stated."
    try:
        dt = datetime.fromisoformat(posted_at.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=UTC)
        age_days = max(0, (datetime.now(UTC) - dt).days)
    except ValueError:
        return 0, "unknown", "Posting date format unrecognised."

    if age_days <= 2:
        return 8, "confirmed", "Posted within 48h — high early-applicant advantage."
    if age_days <= 7:
        return 4, "confirmed", f"Posted {age_days}d ago — fresh listing."
    if age_days <= 21:
        return 0, "confirmed", f"Posted {age_days}d ago."
    if age_days <= 30:
        return -2, "confirmed", f"Posted {age_days}d ago — aging listing."
    return -5, "confirmed", f"Posted {age_days}d ago — older listing."


class BaseScorer:
    """Deterministic 4-dimension scorer."""

    def __init__(self, config: ScorerConfig | None = None):
        self.config = config or load_scorer_config()

    def score(self, job: Job | JobCreate, profile: ProfileConfig) -> ScoreResult:
        title, jd, location = _job_text(job)
        combined = f"{title}\n{jd}".strip()
        combined_l = combined.lower()
        title_l = title.lower()
        weights = self.config.weights

        # ── 1. Experience band ───────────────────────────────────────────────
        w_exp = weights["experience_band"]
        years_req = _extract_required_years(combined_l)
        level_val = job.level.value if hasattr(job.level, "value") else str(job.level)
        is_fresher_profile = profile.target.level in ("fresher", "intern")
        rnd_hit = next((p for p in _RND_EXPERIENCE_PHRASES if p in combined_l), None)

        if rnd_hit and is_fresher_profile:
            exp_ratio = 0.05
            exp_mark = "confirmed"
            exp_text = f"Requires '{rnd_hit}' — exceeds fresher/intern background."
        elif level_val == "intern" or any(
            k in title_l for k in ("intern", "internship", "fresher", "trainee", "graduate")
        ):
            exp_ratio = 1.0 - self.config.experience_penalties["intern_or_fresher"]
            exp_mark = "confirmed"
            exp_text = "Intern / fresher band matches your target level."
        elif level_val == "senior" or any(
            k in title_l for k in ("senior", "staff", "principal", "lead", "architect")
        ) or (years_req is not None and years_req >= 5):
            penalty = (
                self.config.experience_penalties["senior_5_plus_years"]
                if is_fresher_profile
                else 0.2
            )
            exp_ratio = max(0.0, 1.0 - penalty)
            exp_mark = "confirmed"
            yr_note = f" ({years_req}+ yrs)" if years_req else ""
            exp_text = f"Senior role{yr_note} exceeds fresher/intern experience."
        elif years_req is not None and years_req >= 3:
            penalty = self.config.experience_penalties["mid_3_4_years"] if is_fresher_profile else 0.1
            exp_ratio = max(0.0, 1.0 - penalty)
            exp_mark = "confirmed"
            exp_text = f"Requires ~{years_req} years; stretch for current profile."
        elif years_req is not None and years_req <= 2:
            penalty = self.config.experience_penalties["junior_0_2_years"] if is_fresher_profile else 0.0
            exp_ratio = max(0.0, 1.0 - penalty)
            exp_mark = "confirmed"
            exp_text = f"0–{years_req} years band — slight stretch but approachable."
        else:
            exp_ratio = 0.55
            exp_mark = "unknown"
            exp_text = "Experience requirement not stated explicitly."

        exp_pts = round(w_exp * exp_ratio)

        # ── 2. Skill evidence ────────────────────────────────────────────────
        w_skill = weights["skill_evidence"]
        jd_skills = _extract_skills(combined, profile)
        gaps: list[GapRow] = []
        if jd_skills:
            total_w = 0.0
            matched_names: list[str] = []
            for sk in jd_skills:
                w = profile.skill_weight(sk)
                total_w += w
                if w >= 0.4:
                    matched_names.append(sk)
                else:
                    gaps.append(
                        GapRow(
                            skill=sk,
                            ask="Mentioned in job description",
                            reading="none",
                            detail=f"No recorded evidence for {sk} in profile.yaml.",
                        )
                    )
            skill_ratio = min(1.0, total_w / len(jd_skills))
            skill_mark = "confirmed"
            if matched_names:
                skill_text = f"Matched {len(matched_names)}/{len(jd_skills)} skills ({', '.join(matched_names[:4])})."
            else:
                skill_text = f"0/{len(jd_skills)} listed skills evidenced on profile."
        else:
            skill_ratio = 0.45
            skill_mark = "unknown"
            skill_text = "No specific technical stack parsed from description."

        skill_pts = round(w_skill * skill_ratio)

        # ── 3. Career direction & preferred company ──────────────────────────
        w_dir = weights["career_direction"]
        excluded_hits = [
            d for d in profile.target.domains_excluded if d.lower() in combined_l
        ]
        non_swe_hits = [d for d in _NON_SOFTWARE_DISCIPLINES if d in combined_l]
        domain_hits = [
            d for d in profile.target.domains if d.lower() in combined_l
        ]
        family_val = job.family.value if hasattr(job.family, "value") else str(job.family)
        preferred_fam = any(
            f.lower() == family_val.lower() for f in profile.scoring.preferred_families
        )
        is_preferred_company = any(
            c.lower() == job.company.lower() for c in profile.scoring.preferred_companies
        )

        if excluded_hits or non_swe_hits:
            bad = excluded_hits or non_swe_hits
            dir_ratio = max(0.0, 1.0 - self.config.direction["excluded_domain_penalty"])
            dir_mark = "confirmed"
            dir_text = f"Hits non-target discipline ({', '.join(bad[:2])})."
        elif domain_hits or preferred_fam:
            dir_ratio = self.config.direction["matching_domain_bonus"]
            dir_mark = "confirmed" if domain_hits else "inferred"
            hit_label = ", ".join(domain_hits[:2]) if domain_hits else family_val
            dir_text = f"Aligns with target direction ({hit_label})."
        else:
            dir_ratio = self.config.direction["neutral_ratio"]
            dir_mark = "inferred"
            dir_text = "General direction; no strong domain overlap."

        if is_preferred_company:
            dir_text += " Preferred company."

        dir_pts = round(w_dir * dir_ratio) + (5 if is_preferred_company else 0)

        # ── 4. Eligibility & Location ────────────────────────────────────────
        w_elig = weights["eligibility"]
        grad_year = str(profile.education.graduation_year)
        loc_status, loc_note = _location_matches(location, jd, profile)

        if exp_ratio <= 0.1:
            elig_ratio = 0.15
            elig_state = EligibilityState.mismatch
            elig_label = "Experience mismatch"
            elig_mark = "confirmed"
            elig_text = exp_text
        elif loc_status == "mismatch":
            elig_ratio = 0.15
            elig_state = EligibilityState.mismatch
            elig_label = "Location mismatch"
            elig_mark = "confirmed"
            elig_text = loc_note
        elif loc_status == "travel_risk":
            elig_ratio = 0.25
            elig_state = EligibilityState.needs_checking
            elig_label = "Travel / Location check"
            elig_mark = "confirmed"
            elig_text = loc_note
        elif grad_year in combined_l or any(
            k in combined_l for k in ("currently enrolled", "pursuing", "student", "undergraduate")
        ):
            elig_ratio = 1.0 if loc_status == "match" else 0.75
            elig_state = EligibilityState.clear if loc_status == "match" else EligibilityState.needs_checking
            elig_label = "Eligible" if loc_status == "match" else "Needs checking"
            elig_mark = "confirmed"
            elig_text = f"Student / {grad_year} batch eligibility aligns. {loc_note}"
        else:
            elig_ratio = 0.75 if loc_status == "match" else 0.45
            elig_state = EligibilityState.needs_checking
            elig_label = "Needs checking"
            elig_mark = "unknown"
            elig_text = f"Graduation year / eligibility not stated — check manually. {loc_note}"

        elig_pts = round(w_elig * elig_ratio)

        # ── 5. Recency boost (early-applicant advantage) ──────────────────────
        recency_delta, recency_mark, recency_text = _recency_boost(
            getattr(job, "posted_at", None)
        )
        travel_penalty = -10 if loc_status == "travel_risk" else 0

        total_score = max(
            0, min(100, exp_pts + skill_pts + dir_pts + elig_pts + recency_delta + travel_penalty)
        )

        breakdown = [
            BreakdownRow(label="Experience band", mark=exp_mark, text=exp_text),
            BreakdownRow(label="Skill evidence", mark=skill_mark, text=skill_text),
            BreakdownRow(label="Career direction", mark=dir_mark, text=dir_text),
            BreakdownRow(label="Eligibility & Location", mark=elig_mark, text=elig_text),
            BreakdownRow(label="Recency", mark=recency_mark, text=recency_text),
        ]

        card_reason = f"{exp_text} {loc_note}".strip()

        return ScoreResult(
            score=total_score,
            breakdown=breakdown,
            gaps=gaps,
            eligibility=elig_state,
            eligibility_label=elig_label,
            card_reason=card_reason,
        )
