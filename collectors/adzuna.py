"""
Adzuna job collector (optional — only active if ADZUNA_APP_ID & ADZUNA_APP_KEY are set).
"""
from __future__ import annotations

import asyncio
import logging

import httpx

from api.config import get_settings
from api.models.job import EligibilityState
from api.schemas.job import JobCreate
from collectors.base import BaseCollector
from collectors.normalise import infer_family, infer_level, normalise_posted_at

logger = logging.getLogger(__name__)

ADZUNA_BASE_URL = "https://api.adzuna.com/v1/api/jobs"


def _format_stipend(raw: dict) -> str | None:
    s_min = raw.get("salary_min")
    s_max = raw.get("salary_max")
    if s_min is None and s_max is None:
        return None
    if s_min and s_max and s_min != s_max:
        return f"₹{int(s_min):,} – ₹{int(s_max):,}"
    val = s_max or s_min
    return f"₹{int(val):,}" if val else None


class AdzunaCollector(BaseCollector):
    """Collects internship and entry-level listings from Adzuna."""

    name = "adzuna"

    def __init__(self, config: dict | None = None):
        super().__init__(config)
        settings = get_settings()
        self.app_id: str = self.config.get("app_id", settings.adzuna_app_id)
        self.app_key: str = self.config.get("app_key", settings.adzuna_app_key)
        self.country: str = self.config.get("country", settings.adzuna_country)
        self.queries: list[str] = self.config.get("queries", settings.adzuna_queries)
        self.results_per_page: int = int(
            self.config.get("results_per_page", settings.adzuna_results_per_page)
        )
        self.max_pages: int = int(self.config.get("max_pages", 1))

    async def _fetch_query_page(
        self, client: httpx.AsyncClient, query: str, page: int
    ) -> list[JobCreate]:
        url = f"{ADZUNA_BASE_URL}/{self.country}/search/{page}"
        params = {
            "app_id": self.app_id,
            "app_key": self.app_key,
            "what": query,
            "results_per_page": self.results_per_page,
            "content-type": "application/json",
        }
        payload = await self._get(url, params=params, client=client)
        results = payload.get("results") or []
        jobs: list[JobCreate] = []
        for item in results:
            job = self._normalise(item)
            if job is not None:
                jobs.append(job)
        return jobs

    def _normalise(self, item: dict) -> JobCreate | None:
        title = (item.get("title") or "").strip()
        company_obj = item.get("company") or {}
        company = (
            company_obj.get("display_name")
            if isinstance(company_obj, dict)
            else str(company_obj)
        )
        company = (company or "").strip()
        if not title or not company:
            return None

        location_obj = item.get("location") or {}
        location = (
            location_obj.get("display_name")
            if isinstance(location_obj, dict)
            else str(location_obj)
        )
        description = (item.get("description") or "").strip()
        redirect_url = item.get("redirect_url")
        family = infer_family(title, description)
        level, level_label = infer_level(title, description)

        return JobCreate(
            company=company[:255],
            title=title[:255],
            location=(location or "")[:255] or None,
            season=None,
            family=family,
            level=level,
            level_label=level_label,
            source_url=redirect_url,
            source_label="Adzuna",
            jd_text=description or None,
            posted_at=normalise_posted_at(item.get("created")),
            stipend=_format_stipend(item),
            eligibility=EligibilityState.needs_checking,
            eligibility_label="Needs checking",
        )

    async def fetch(self) -> list[JobCreate]:
        if not self.app_id or not self.app_key:
            logger.warning("Adzuna credentials not configured; skipping Adzuna collector.")
            return []

        async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
            tasks = [
                self._fetch_query_page(client, query, page)
                for query in self.queries
                for page in range(1, self.max_pages + 1)
            ]
            batches = await asyncio.gather(*tasks, return_exceptions=True)

        seen_urls: set[str] = set()
        seen_keys: set[tuple[str, str]] = set()
        jobs: list[JobCreate] = []
        for batch in batches:
            if isinstance(batch, BaseException):
                logger.warning("Adzuna query batch failed: %s", batch)
                continue
            for job in batch:
                key = (job.company.lower(), job.title.lower())
                if job.source_url and job.source_url in seen_urls:
                    continue
                if key in seen_keys:
                    continue
                if job.source_url:
                    seen_urls.add(job.source_url)
                seen_keys.add(key)
                jobs.append(job)

        logger.info("Adzuna collector fetched %d unique jobs.", len(jobs))
        return jobs
