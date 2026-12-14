"""
Base collector protocol.

Every job source adapter inherits from BaseCollector and implements fetch().
The pipeline calls fetch() and gets back a list of JobCreate instances —
it never touches source-specific code directly.
"""
from __future__ import annotations

import asyncio
import logging
from abc import ABC, abstractmethod

import httpx

from api.schemas.job import JobCreate

logger = logging.getLogger(__name__)


class BaseCollector(ABC):
    """
    Abstract base for all job source adapters.

    Subclass this in collectors/<source_name>.py.
    Implement fetch() to return JobCreate instances.
    Use _get() for all HTTP requests (handles retries and exponential backoff).
    """

    name: str = "base"

    def __init__(self, config: dict | None = None):
        self.config = config or {}

    @abstractmethod
    async def fetch(self) -> list[JobCreate]:
        """
        Fetch and normalise job listings from the source.
        Returns a list of JobCreate instances ready to persist.
        Never mutates the database — the pipeline does that.
        """

    async def safe_fetch(self) -> list[JobCreate]:
        """
        Failure-isolated wrapper around fetch().
        A failing collector logs the error and returns [] so it never breaks the pipeline.
        """
        try:
            return await self.fetch()
        except Exception as exc:
            logger.exception("Collector '%s' failed: %s", self.name, exc)
            return []

    async def _get(
        self,
        url: str,
        params: dict | None = None,
        *,
        retries: int = 3,
        timeout: float = 15.0,
        client: httpx.AsyncClient | None = None,
    ) -> dict:
        """
        Internal HTTP GET with retry and exponential backoff on 429/5xx/network errors.
        """
        last_exc: Exception | None = None
        owns_client = client is None
        http = client or httpx.AsyncClient(timeout=timeout, follow_redirects=True)
        try:
            for attempt in range(retries):
                try:
                    resp = await http.get(url, params=params)
                    if resp.status_code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                        wait = 0.5 * (2**attempt)
                        logger.warning(
                            "Collector '%s' HTTP %s on %s; retrying in %.1fs",
                            self.name,
                            resp.status_code,
                            url,
                            wait,
                        )
                        await asyncio.sleep(wait)
                        continue
                    resp.raise_for_status()
                    if len(resp.content) > 5_000_000:
                        raise ValueError(f"Response from {url} exceeded 5MB safety limit")
                    data = resp.json()
                    return data if isinstance(data, dict) else {"results": data}
                except (httpx.RequestError, httpx.HTTPStatusError) as exc:
                    last_exc = exc
                    if attempt < retries - 1:
                        wait = 0.5 * (2**attempt)
                        logger.warning(
                            "Collector '%s' request error (%s) on %s; retrying in %.1fs",
                            self.name,
                            type(exc).__name__,
                            url,
                            wait,
                        )
                        await asyncio.sleep(wait)
                    else:
                        raise
        finally:
            if owns_client:
                await http.aclose()
        assert last_exc is not None
        raise last_exc
