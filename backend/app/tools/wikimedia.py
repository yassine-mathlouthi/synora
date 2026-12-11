import asyncio
import re
from datetime import UTC, datetime
from html import unescape
from time import monotonic
from urllib.parse import quote

import httpx
from pydantic import BaseModel, ValidationError

from app.schemas.research import Source


class SearchUnavailable(Exception):
    pass


class Page(BaseModel):
    id: int
    key: str
    title: str
    excerpt: str


class SearchResponse(BaseModel):
    pages: list[Page]


class WikimediaSearch:
    ENDPOINT = "https://en.wikipedia.org/w/rest.php/v1/search/page"

    def __init__(self, client: httpx.AsyncClient, user_agent: str) -> None:
        self.client, self.user_agent = client, user_agent
        self.lock = asyncio.Lock()
        self.next_request = 0.0

    async def search(self, query: str, limit: int) -> list[Source]:
        # The model controls only a query parameter, never the destination or a redirect.
        async with self.lock:
            await asyncio.sleep(max(0.0, self.next_request - monotonic()))
            try:
                async with self.client.stream(
                    "GET",
                    self.ENDPOINT,
                    params={"q": query, "limit": limit},
                    headers={"User-Agent": self.user_agent},
                    follow_redirects=False,
                ) as response:
                    if response.status_code == 429:
                        delay = response.headers.get("Retry-After", "")
                        self.next_request = monotonic() + (
                            max(30, min(int(delay[:9]), 86400))
                            if delay.isascii() and delay.isdigit()
                            else 60
                        )
                    response.raise_for_status()
                    body = bytearray()
                    async for chunk in response.aiter_bytes():
                        body.extend(chunk)
                        if len(body) > 100_000:
                            raise SearchUnavailable(
                                "Public research response exceeded the size limit"
                            )
                    result = SearchResponse.model_validate_json(body)
            except (httpx.HTTPError, ValidationError):
                raise SearchUnavailable("Wikimedia search is unavailable") from None
            finally:
                self.next_request = max(self.next_request, monotonic() + 1)
        retrieved_at = datetime.now(UTC)
        sources = []
        for page in result.pages[:limit]:
            excerpt = " ".join(unescape(re.sub(r"<[^>]*>", "", page.excerpt)).split())[:650]
            if excerpt:
                sources.append(
                    Source(
                        id=f"wiki-{page.id}",
                        title=page.title,
                        url=f"https://en.wikipedia.org/wiki/{quote(page.key, safe='')}",
                        publisher="Wikipedia",
                        retrieved_at=retrieved_at,
                        excerpt=excerpt,
                    )
                )
        return sources


def index_sources(sources: list[Source]) -> dict[str, Source]:
    indexed: dict[str, Source] = {}
    for source in sources:
        previous = indexed.get(source.id)
        if previous is None:
            indexed[source.id] = source
        elif source.excerpt not in previous.excerpt:
            indexed[source.id] = previous.model_copy(
                update={"excerpt": f"{previous.excerpt}\n{source.excerpt}"[:2000]}
            )
    return indexed
