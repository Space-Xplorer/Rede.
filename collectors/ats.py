"""
Public ATS collectors (zero API keys required):
  - GreenhouseCollector: https://boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true
  - LeverCollector:      https://api.lever.co/v0/postings/{token}?mode=json
  - AshbyCollector:      https://api.ashbyhq.com/posting-api/job-board/{token}

Pattern learned from open-source aggregators (kalil0321/ats-scrapers, jobtrawl, job-agent):
query public ATS JSON endpoints directly with concurrent httpx requests and per-board
failure isolation.
"""
from __future__ import annotations

import asyncio
import logging

import httpx

from api.models.job import EligibilityState
from api.schemas.job import JobCreate
from api.sources import BoardTarget
from collectors.base import BaseCollector
from collectors.normalise import (
    extract_salary,
    infer_family,
    infer_level,
    normalise_posted_at,
    sort_job_candidates,
    strip_html,
)

logger = logging.getLogger(__name__)


def _matches_keywords(title: str, keywords: list[str]) -> bool:
    if not keywords:
        return True
    title_l = title.lower()
    return any(kw.lower() in title_l for kw in keywords)


class _BoardATSCollector(BaseCollector):
    """Shared concurrent board-fetching & failure-isolation base for ATS platforms."""

    source_label: str = "ATS"

    def __init__(self, config: dict | None = None):
        super().__init__(config)
        raw_boards = self.config.get("boards") or []
        self.boards: list[BoardTarget] = [
            b if isinstance(b, BoardTarget) else BoardTarget.model_validate(b)
            for b in raw_boards
        ]
        self.title_keywords: list[str] = list(self.config.get("title_keywords") or [])
        self.max_per_board: int = int(self.config.get("max_per_board") or 15)

    async def _fetch_board(self, client: httpx.AsyncClient, board: BoardTarget) -> list[JobCreate]:
        raise NotImplementedError

    async def fetch(self) -> list[JobCreate]:
        if not self.boards:
            return []

        async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
            batches = await asyncio.gather(
                *(self._fetch_board(client, b) for b in self.boards),
                return_exceptions=True,
            )

        jobs: list[JobCreate] = []
        seen_urls: set[str] = set()
        for board, batch in zip(self.boards, batches, strict=False):
            if isinstance(batch, BaseException):
                logger.warning(
                    "%s board '%s' failed: %s", self.source_label, board.token, batch
                )
                continue
            for job in sort_job_candidates(batch)[: self.max_per_board]:
                if job.source_url and job.source_url in seen_urls:
                    continue
                if job.source_url:
                    seen_urls.add(job.source_url)
                jobs.append(job)

        logger.info("%s collector fetched %d jobs across %d boards.", self.source_label, len(jobs), len(self.boards))
        return jobs


class GreenhouseCollector(_BoardATSCollector):
    """Fetches public jobs from Greenhouse boards."""

    name = "greenhouse"
    source_label = "Greenhouse"

    async def _fetch_board(self, client: httpx.AsyncClient, board: BoardTarget) -> list[JobCreate]:
        url = f"https://boards-api.greenhouse.io/v1/boards/{board.token}/jobs"
        payload = await self._get(url, params={"content": "true"}, client=client)
        company_name = board.name or board.token.replace("-", " ").title()
        jobs: list[JobCreate] = []

        for item in payload.get("jobs") or []:
            title = (item.get("title") or "").strip()
            if not title or not _matches_keywords(title, self.title_keywords):
                continue
            loc_obj = item.get("location") or {}
            location = (loc_obj.get("name") if isinstance(loc_obj, dict) else str(loc_obj)) or ""
            jd_text = strip_html(item.get("content"))
            family = infer_family(title, jd_text)
            level, level_label = infer_level(title, jd_text)

            jobs.append(
                JobCreate(
                    company=company_name[:255],
                    title=title[:255],
                    location=location[:255] or None,
                    season=None,
                    family=family,
                    level=level,
                    level_label=level_label,
                    source_url=item.get("absolute_url"),
                    source_label="Greenhouse",
                    jd_text=jd_text or None,
                    posted_at=normalise_posted_at(item.get("updated_at") or item.get("first_published")),
                    stipend=extract_salary(jd_text),
                    eligibility=EligibilityState.needs_checking,
                    eligibility_label="Needs checking",
                )
            )
        return jobs


class LeverCollector(_BoardATSCollector):
    """Fetches public jobs from Lever postings API."""

    name = "lever"
    source_label = "Lever"

    async def _fetch_board(self, client: httpx.AsyncClient, board: BoardTarget) -> list[JobCreate]:
        url = f"https://api.lever.co/v0/postings/{board.token}"
        payload = await self._get(url, params={"mode": "json"}, client=client)
        items = payload.get("results") or []
        company_name = board.name or board.token.replace("-", " ").title()
        jobs: list[JobCreate] = []

        for item in items:
            title = (item.get("text") or "").strip()
            if not title or not _matches_keywords(title, self.title_keywords):
                continue
            cats = item.get("categories") or {}
            location = (cats.get("location") if isinstance(cats, dict) else "") or ""
            jd_text = (item.get("descriptionPlain") or strip_html(item.get("description"))).strip()
            family = infer_family(title, jd_text)
            level, level_label = infer_level(title, jd_text)

            jobs.append(
                JobCreate(
                    company=company_name[:255],
                    title=title[:255],
                    location=location[:255] or None,
                    season=None,
                    family=family,
                    level=level,
                    level_label=level_label,
                    source_url=item.get("hostedUrl") or item.get("applyUrl"),
                    source_label="Lever",
                    jd_text=jd_text or None,
                    posted_at=normalise_posted_at(item.get("createdAt")),
                    stipend=extract_salary(jd_text),
                    eligibility=EligibilityState.needs_checking,
                    eligibility_label="Needs checking",
                )
            )
        return jobs


class AshbyCollector(_BoardATSCollector):
    """Fetches public jobs from Ashby job board API."""

    name = "ashby"
    source_label = "Ashby"

    async def _fetch_board(self, client: httpx.AsyncClient, board: BoardTarget) -> list[JobCreate]:
        url = f"https://api.ashbyhq.com/posting-api/job-board/{board.token}"
        payload = await self._get(url, client=client)
        company_name = board.name or board.token.replace("-", " ").title()
        jobs: list[JobCreate] = []

        for item in payload.get("jobs") or []:
            title = (item.get("title") or "").strip()
            if not title or not _matches_keywords(title, self.title_keywords):
                continue
            location = (item.get("location") or "").strip()
            jd_text = (
                item.get("descriptionPlain") or strip_html(item.get("descriptionHtml"))
            ).strip()
            family = infer_family(title, jd_text)
            level, level_label = infer_level(title, jd_text)

            jobs.append(
                JobCreate(
                    company=company_name[:255],
                    title=title[:255],
                    location=location[:255] or None,
                    season=None,
                    family=family,
                    level=level,
                    level_label=level_label,
                    source_url=item.get("jobUrl") or item.get("applyUrl"),
                    source_label="Ashby",
                    jd_text=jd_text or None,
                    posted_at=normalise_posted_at(item.get("publishedAt") or item.get("updatedAt")),
                    stipend=extract_salary(jd_text),
                    eligibility=EligibilityState.needs_checking,
                    eligibility_label="Needs checking",
                )
            )
        return jobs
