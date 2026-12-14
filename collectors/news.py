"""
News collector — fetches up to 10 relevant CS / AI / Science articles from:
  - DEV Community public JSON API (dev.to/api/articles)
  - Public Substack & arXiv CS RSS/Atom feeds

Ranks articles against profile.yaml (target.domains + skills + priority_skills),
deduplicates by URL, and caches the top 10 in data/news_cache.json.
"""
from __future__ import annotations

import asyncio
import json
import logging
import xml.etree.ElementTree as ET
from pathlib import Path

import httpx
from pydantic import BaseModel, Field, field_validator

from api.profile import ProfileConfig, ProfileValidationError, load_profile
from collectors.normalise import strip_html

logger = logging.getLogger(__name__)

DEVTO_API = "https://dev.to/api/articles"

DEFAULT_RSS_FEEDS: list[tuple[str, str]] = [
    ("Substack · Ahead of AI", "https://magazine.sebastianraschka.com/feed"),
    ("Substack · Interconnects", "https://www.interconnects.ai/feed"),
    ("arXiv CS.AI", "https://export.arxiv.org/rss/cs.AI"),
]

DEFAULT_DEVTO_TAGS = ("ai", "computerscience", "python")


class NewsItem(BaseModel):
    title: str
    url: str
    source: str
    summary: str = ""
    tags: list[str] = Field(default_factory=list)
    published_at: str | None = None
    reading_time_minutes: int | None = None
    relevance_score: int = 0
    relevance_reason: str = ""

    @field_validator("url")
    @classmethod
    def validate_http_url(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned.lower().startswith(("http://", "https://")):
            raise ValueError("NewsItem url must use http:// or https://")
        return cleaned


def _parse_rss_or_atom(xml_text: str, source_name: str) -> list[NewsItem]:
    items: list[NewsItem] = []
    if not xml_text or len(xml_text) > 1_000_000:
        return items
    # Reject XML entity / DTD declarations defensively
    upper_head = xml_text[:2048].upper()
    if "<!DOCTYPE" in upper_head or "<!ENTITY" in upper_head:
        return items
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return items

    # RSS 2.0 (<channel><item>...) or RSS 1.0/RDF (<item>...)
    for elem in root.iter():
        tag = elem.tag.split("}")[-1].lower()
        if tag not in ("item", "entry"):
            continue
        title = ""
        link = ""
        desc = ""
        pub = None
        for child in elem:
            ctag = child.tag.split("}")[-1].lower()
            if ctag == "title" and child.text:
                title = child.text.strip()
            elif ctag == "link":
                link = (child.attrib.get("href") or child.text or "").strip()
            elif ctag in ("description", "summary", "content") and child.text and not desc:
                desc = strip_html(child.text)[:280]
            elif ctag in ("pubdate", "published", "updated") and child.text and not pub:
                pub = child.text.strip()
        if title and link.lower().startswith(("http://", "https://")):
            items.append(
                NewsItem(
                    title=title[:255],
                    url=link,
                    source=source_name,
                    summary=desc,
                    published_at=pub,
                )
            )
    return items[:8]


def _score_relevance(item: NewsItem, profile: ProfileConfig | None) -> NewsItem:
    text = f"{item.title} {item.summary} {' '.join(item.tags)}".lower()
    if profile is None:
        item.relevance_score = 50
        item.relevance_reason = "General CS / Science feed match."
        return item

    hits: list[str] = []
    score = 20

    for kw in profile.scoring.priority_skills:
        if kw.lower() in text:
            score += 18
            hits.append(kw)
    for dom in profile.target.domains:
        if dom.lower() in text:
            score += 15
            if dom not in hits:
                hits.append(dom)
    for sk in profile.skills[:15]:
        if sk.name.lower() in text:
            score += 8
            if sk.name not in hits:
                hits.append(sk.name)

    for excluded in profile.target.domains_excluded:
        if excluded.lower() in text:
            score -= 25

    item.relevance_score = max(0, min(100, score))
    if hits:
        item.relevance_reason = f"Matches your interests: {', '.join(hits[:4])}."
    else:
        item.relevance_reason = f"Curated from {item.source} (CS & Science)."
    return item


class NewsCollector:
    """Fetches and ranks up to `limit` (default 10) relevant tech/science articles."""

    def __init__(
        self,
        *,
        limit: int = 10,
        cache_path: Path | None = None,
        rss_feeds: list[tuple[str, str]] | None = None,
        devto_tags: tuple[str, ...] = DEFAULT_DEVTO_TAGS,
    ):
        self.limit = limit
        self.cache_path = cache_path or (
            Path(__file__).parent.parent / "data" / "news_cache.json"
        )
        self.rss_feeds = rss_feeds if rss_feeds is not None else DEFAULT_RSS_FEEDS
        self.devto_tags = devto_tags

    def load_cached(self) -> list[NewsItem]:
        if not self.cache_path.exists():
            return []
        try:
            raw = json.loads(self.cache_path.read_text(encoding="utf-8"))
            if isinstance(raw, list):
                return [NewsItem.model_validate(x) for x in raw[: self.limit]]
        except Exception:
            pass
        return []

    def save_cached(self, items: list[NewsItem]) -> None:
        try:
            self.cache_path.parent.mkdir(parents=True, exist_ok=True)
            self.cache_path.write_text(
                json.dumps([i.model_dump() for i in items], indent=2, ensure_ascii=False),
                encoding="utf-8",
            )
        except Exception as exc:
            logger.warning("Failed to write news cache: %s", exc)

    async def _fetch_devto(self, client: httpx.AsyncClient, tag: str) -> list[NewsItem]:
        try:
            resp = await client.get(
                DEVTO_API,
                params={"tag": tag, "per_page": 8, "top": 7},
            )
            resp.raise_for_status()
            rows = resp.json()
            out: list[NewsItem] = []
            for r in rows if isinstance(rows, list) else []:
                title = (r.get("title") or "").strip()
                url = (r.get("url") or "").strip()
                if not title or not url:
                    continue
                out.append(
                    NewsItem(
                        title=title[:255],
                        url=url,
                        source="DEV Community",
                        summary=(r.get("description") or "").strip()[:280],
                        tags=list(r.get("tag_list") or []),
                        published_at=r.get("published_at"),
                        reading_time_minutes=r.get("reading_time_minutes"),
                    )
                )
            return out
        except Exception as exc:
            logger.warning("DEV Community fetch (%s) failed: %s", tag, exc)
            return []

    async def _fetch_rss(
        self, client: httpx.AsyncClient, source_name: str, url: str
    ) -> list[NewsItem]:
        try:
            resp = await client.get(url)
            resp.raise_for_status()
            return _parse_rss_or_atom(resp.text, source_name)
        except Exception as exc:
            logger.warning("RSS feed '%s' failed: %s", source_name, exc)
            return []

    async def refresh(self, profile_path: Path | None = None) -> list[NewsItem]:
        try:
            profile: ProfileConfig | None = load_profile(profile_path)
        except ProfileValidationError:
            profile = None

        async with httpx.AsyncClient(timeout=12.0, follow_redirects=True) as client:
            tasks = [self._fetch_devto(client, tag) for tag in self.devto_tags]
            tasks.extend(self._fetch_rss(client, name, url) for name, url in self.rss_feeds)
            batches = await asyncio.gather(*tasks, return_exceptions=True)

        seen_urls: set[str] = set()
        candidates: list[NewsItem] = []
        for batch in batches:
            if isinstance(batch, BaseException):
                continue
            for item in batch:
                if item.url in seen_urls:
                    continue
                seen_urls.add(item.url)
                candidates.append(_score_relevance(item, profile))

        candidates.sort(key=lambda i: i.relevance_score, reverse=True)
        top = candidates[: self.limit]
        if top:
            self.save_cached(top)
        return top
