"""
Base collector protocol.

Every job source adapter inherits from BaseCollector and implements fetch().
The pipeline calls fetch() and gets back a list of JobCreate instances —
it never touches source-specific code directly.

No adapter is implemented yet. This file defines the contract.
"""
from abc import ABC, abstractmethod

from api.schemas.job import JobCreate


class BaseCollector(ABC):
    """
    Abstract base for all job source adapters.

    Subclass this in collectors/<source_name>.py.
    Implement fetch() to return JobCreate instances.
    Use _get() for all HTTP requests (handles retries and backoff).
    """

    def __init__(self, config: dict):
        self.config = config

    @abstractmethod
    async def fetch(self) -> list[JobCreate]:
        """
        Fetch and normalise job listings from the source.
        Returns a list of JobCreate instances ready to persist.
        Never mutates the database — the pipeline does that.
        """

    async def _get(self, url: str, params: dict | None = None) -> dict:
        """
        Internal HTTP GET with retry and exponential backoff.
        All subclasses should use this for external requests.
        Implementation: httpx with tenacity retry (wired in a later slice).
        """
        raise NotImplementedError("HTTP client wired in a later slice")
