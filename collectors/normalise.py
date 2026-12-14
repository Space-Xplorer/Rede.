"""
Shared normalisation helpers for all job collectors.

Extracts family (SWE / AI / Other), level (intern / senior / unknown),
salary/stipend strings, and clean plain-text JD from HTML payloads.
"""
from __future__ import annotations

import html
import re
from datetime import UTC, datetime
from typing import TYPE_CHECKING

from api.models.job import JobFamily, JobLevel

if TYPE_CHECKING:
    from api.schemas.job import JobCreate

_AI_KEYWORDS = (
    " ai ",
    "ai/",
    "/ai",
    "machine learning",
    "deep learning",
    "llm",
    "nlp",
    "data science",
    "ml ",
    "mlops",
    "genai",
    "artificial intelligence",
)

_SWE_KEYWORDS = (
    "software",
    "developer",
    "engineer",
    "backend",
    "frontend",
    "full stack",
    "fullstack",
    "python",
    "react",
    "java",
    "golang",
    "devops",
    "platform",
    "infrastructure",
)

_SENIOR_TITLE_KEYWORDS = (
    "senior",
    "staff",
    "principal",
    "lead",
    "architect",
    "director",
    "manager",
    "vp ",
)

_SENIOR_JD_PHRASES = (
    "deep expertise",
    "hands-on r&d",
    "industry experience",
    "proven track record",
    "phd",
    "doctorate",
)

_INTERN_KEYWORDS = (
    "intern",
    "internship",
    "trainee",
    "apprentice",
    "fresher",
    "new grad",
    "graduate",
    "co-op",
)

_SALARY_PATTERNS = (
    # $320,000 - $405,000 USD or $120,000–$160,000
    re.compile(
        r"(\$\s?\d{2,3}(?:,\d{3})+(?:\s*[-–—to]+\s*\$\s?\d{2,3}(?:,\d{3})+)?(?:\s*(?:USD|per\s+year|annually|/yr|/year|/mo|/month))?)",
        re.IGNORECASE,
    ),
    # $120k - $150k
    re.compile(
        r"(\$\s?\d{2,3}k(?:\s*[-–—to]+\s*\$\s?\d{2,3}k)?(?:\s*(?:USD|/yr|/year))?)",
        re.IGNORECASE,
    ),
    # ₹25,000 - ₹50,000/month or INR 12-18 LPA
    re.compile(
        r"((?:₹|INR|Rs\.?)\s?\d[\d,]*(?:\s*[-–—to]+\s*(?:₹|INR|Rs\.?)?\s?\d[\d,]*)?(?:\s*(?:LPA|per\s+month|/month|/mo|/year))?)",
        re.IGNORECASE,
    ),
)


def strip_html(raw: str | None) -> str:
    """Convert HTML job descriptions into clean, readable text preserving paragraphs and bullets."""
    if not raw:
        return ""
    text = html.unescape(raw)
    # Turn list items into bullet lines and block boundaries into newlines
    text = re.sub(r"<\s*li[^>]*>", "\n• ", text, flags=re.IGNORECASE)
    text = re.sub(
        r"<\s*/?(?:p|div|br|h[1-6]|ul|ol|tr|section|article)[^>]*>",
        "\n",
        text,
        flags=re.IGNORECASE,
    )
    text = re.sub(r"<[^>]+>", " ", text)
    lines = [re.sub(r"[ \t\xa0]+", " ", line).strip() for line in text.splitlines()]
    # Collapse consecutive blank lines while keeping single paragraph breaks
    cleaned: list[str] = []
    for line in lines:
        if not line:
            if cleaned and cleaned[-1] != "":
                cleaned.append("")
        else:
            cleaned.append(line)
    return "\n".join(cleaned).strip()


def normalise_posted_at(raw: object) -> str | None:
    """Normalise an epoch-ms integer or ISO timestamp string into ISO-8601 UTC."""
    if raw is None or raw == "":
        return None
    if isinstance(raw, (int, float)):
        ts = raw / 1000.0 if raw > 1e11 else float(raw)
        return datetime.fromtimestamp(ts, tz=UTC).isoformat()
    text = str(raw).strip()
    if not text:
        return None
    try:
        dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=UTC)
        return dt.astimezone(UTC).isoformat()
    except ValueError:
        return text[:32]


def extract_salary(text: str | None) -> str | None:
    """Extract the first clean salary/stipend range from a JD string."""
    if not text:
        return None
    for pat in _SALARY_PATTERNS:
        m = pat.search(text)
        if m:
            val = re.sub(r"\s+", " ", m.group(1)).strip()
            if len(val) <= 80:
                return val
    return None


def infer_family(title: str, description: str) -> JobFamily:
    text = f" {title} {description} ".lower()
    if any(kw in text for kw in _AI_KEYWORDS):
        return JobFamily.ai
    if any(kw in text for kw in _SWE_KEYWORDS):
        return JobFamily.swe
    return JobFamily.other


def sort_job_candidates(jobs: list[JobCreate]) -> list[JobCreate]:
    """Order candidate jobs with intern roles first, then newest posted_at descending."""
    ordered = sorted(jobs, key=lambda j: j.posted_at or "", reverse=True)
    ordered.sort(key=lambda j: 0 if j.level.value == "intern" else 1)
    return ordered


def infer_level(title: str, description: str) -> tuple[JobLevel, str | None]:
    title_l = title.lower()
    combined = f"{title_l} {description.lower()}"

    if any(kw in title_l for kw in _INTERN_KEYWORDS):
        return JobLevel.intern, "Intern"
    if any(kw in title_l for kw in _SENIOR_TITLE_KEYWORDS):
        return JobLevel.senior, "Senior"
    if any(phrase in combined for phrase in _SENIOR_JD_PHRASES):
        return JobLevel.senior, "Experienced / R&D"
    if re.search(r"\b([5-9]|1\d)\+?\s*(years|yrs)\b", combined):
        return JobLevel.senior, "Experienced"
    if "internship" in combined:
        return JobLevel.intern, "Intern"
    return JobLevel.unknown, None
