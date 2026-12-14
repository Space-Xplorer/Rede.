"""
Remotive public remote jobs collector (zero API key required).
Endpoint: https://remotive.com/api/remote-jobs
"""
from __future__ import annotations

import logging

from api.models.job import EligibilityState
from api.schemas.job import JobCreate
from collectors.base import BaseCollector
from collectors.normalise import (
    infer_family,
    infer_level,
    normalise_posted_at,
    strip_html,
)

logger = logging.getLogger(__name__)

REMOTIVE_API_URL = "https://remotive.com/api/remote-jobs"


class RemotiveCollector(BaseCollector):
    """Fetches remote tech listings from Remotive's public JSON API."""

    name = "remotive"

    def __init__(self, config: dict | None = None):
        super().__init__(config)
        self.category: str = str(self.config.get("category", "software-dev"))
        self.limit: int = int(self.config.get("limit", 25))
        self.title_keywords: list[str] = list(self.config.get("title_keywords") or [])

    async def fetch(self) -> list[JobCreate]:
        payload = await self._get(
            REMOTIVE_API_URL,
            params={"category": self.category, "limit": self.limit},
        )
        jobs: list[JobCreate] = []
        for item in payload.get("jobs") or []:
            title = (item.get("title") or "").strip()
            company = (item.get("company_name") or "").strip()
            if not title or not company:
                continue
            if self.title_keywords and not any(
                kw.lower() in title.lower() for kw in self.title_keywords
            ):
                continue

            jd_text = strip_html(item.get("description"))
            location = (item.get("candidate_required_location") or "Remote").strip()
            salary = (item.get("salary") or "").strip() or None
            family = infer_family(title, jd_text)
            level, level_label = infer_level(title, jd_text)

            jobs.append(
                JobCreate(
                    company=company[:255],
                    title=title[:255],
                    location=location[:255] or "Remote",
                    season=None,
                    family=family,
                    level=level,
                    level_label=level_label,
                    source_url=item.get("url"),
                    source_label="Remotive",
                    jd_text=jd_text or None,
                    posted_at=normalise_posted_at(item.get("publication_date")),
                    stipend=salary[:255] if salary else None,
                    eligibility=EligibilityState.needs_checking,
                    eligibility_label="Needs checking",
                )
            )
        logger.info("Remotive collector fetched %d jobs.", len(jobs))
        return jobs
