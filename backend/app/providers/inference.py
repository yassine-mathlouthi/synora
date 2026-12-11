from typing import Protocol, TypeVar

from openai import APIConnectionError, APIStatusError, AsyncOpenAI, omit
from pydantic import BaseModel, ValidationError

from app.core.config import LOW_COST_OPENAI_MODEL
from app.schemas.research import Usage

Output = TypeVar("Output", bound=BaseModel)


class InferenceError(Exception):
    def __init__(self, message: str, *, retryable: bool = False) -> None:
        super().__init__(message)
        self.retryable = retryable


class Inference(Protocol):
    async def generate(
        self, instructions: str, data: str, schema: type[Output]
    ) -> tuple[Output, Usage | None]: ...


class OpenAIInference:
    def __init__(self, client: AsyncOpenAI, model: str, limit: int) -> None:
        self.client, self.model, self.limit = client, model, limit

    async def generate(
        self, instructions: str, data: str, schema: type[Output]
    ) -> tuple[Output, Usage | None]:
        try:
            result = await self.client.responses.create(
                model=self.model,
                instructions=instructions + "\nReturn JSON matching the supplied schema.",
                input=f"Schema: {schema.model_json_schema()}\nData: {data}",
                text={"format": {"type": "json_object"}},
                max_output_tokens=self.limit,
                reasoning={"effort": "none"} if self.model == LOW_COST_OPENAI_MODEL else omit,
                store=False,
            )
            usage = result.usage
            return schema.model_validate_json(result.output_text), (
                Usage(input_tokens=usage.input_tokens, output_tokens=usage.output_tokens)
                if usage
                else None
            )
        except ValidationError:
            raise InferenceError(
                "Model returned an invalid structured response", retryable=True
            ) from None
        except APIConnectionError:
            raise InferenceError("Could not connect to OpenAI", retryable=True) from None
        except APIStatusError as error:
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
