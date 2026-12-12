import json
from collections.abc import Awaitable, Callable
from typing import Protocol, TypeVar

from openai import APIConnectionError, APIStatusError, AsyncOpenAI, omit
from pydantic import BaseModel, ValidationError

from app.core.config import LOW_COST_OPENAI_MODEL
from app.schemas.research import Usage

Output = TypeVar("Output", bound=BaseModel)
RecordUsage = Callable[[str, Usage, int | None], Awaitable[None]]


def estimate_cost_nanodollars(
    model: str, usage: Usage, cached_tokens: int, cache_write_tokens: int
) -> int | None:
    if model != LOW_COST_OPENAI_MODEL:
        return None
    # GPT-6 Luna standard USD rates per million tokens: .10/.01/.125/.50.
    hits = min(usage.input_tokens, max(0, cached_tokens))
    writes = min(usage.input_tokens - hits, max(0, cache_write_tokens))
    uncached = usage.input_tokens - hits - writes
    return uncached * 100 + hits * 10 + writes * 125 + usage.output_tokens * 500


class InferenceError(Exception):
    def __init__(self, message: str, *, retryable: bool = False) -> None:
        super().__init__(message)
        self.retryable = retryable


class Inference(Protocol):
    async def generate(
        self, instructions: str, data: str, schema: type[Output]
    ) -> tuple[Output, Usage | None]: ...


class OpenAIInference:
    def __init__(
        self, client: AsyncOpenAI, model: str, limit: int, record_usage: RecordUsage
    ) -> None:
        self.client, self.model, self.limit = client, model, limit
        self.record_usage = record_usage

    async def generate(
        self, instructions: str, data: str, schema: type[Output]
    ) -> tuple[Output, Usage | None]:
        try:
            result = await self.client.responses.create(
                model=self.model,
                instructions=instructions + "\nReturn JSON matching the supplied schema.",
                # JSON mode requires the word "JSON" in input, not only in instructions.
                input=f"JSON schema: {json.dumps(schema.model_json_schema())}\nData: {data}",
                text={"format": {"type": "json_object"}},
                max_output_tokens=self.limit,
                reasoning={"effort": "none"} if self.model == LOW_COST_OPENAI_MODEL else omit,
                store=False,
            )
            usage = None
            if result.usage:
                usage = Usage(
                    input_tokens=result.usage.input_tokens, output_tokens=result.usage.output_tokens
                )
                details = result.usage.input_tokens_details
                cost = estimate_cost_nanodollars(
                    self.model,
                    usage,
                    details.cached_tokens,
                    getattr(details, "cache_write_tokens", 0),
                )
                await self.record_usage(self.model, usage, cost)
            return schema.model_validate_json(result.output_text), usage
        except ValidationError:
            raise InferenceError(
                "Model returned an invalid structured response", retryable=True
            ) from None
        except APIConnectionError:
            raise InferenceError("Could not connect to OpenAI", retryable=True) from None
        except APIStatusError as error:
            if error.status_code == 400 and error.param:
                raise InferenceError(
                    f"OpenAI rejected the '{error.param}' parameter (HTTP 400)."
                ) from None
            if error.status_code == 401:
                raise InferenceError("OpenAI rejected the API key. Check OPENAI_API_KEY.") from None
            if error.code == "insufficient_quota":
                raise InferenceError(
                    "OpenAI API quota is exhausted. Check project billing."
                ) from None
            raise InferenceError(
                f"OpenAI rejected the request (HTTP {error.status_code})",
                retryable=error.status_code == 429 or error.status_code >= 500,
            ) from None
