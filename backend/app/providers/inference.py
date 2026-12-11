from typing import Protocol, TypeVar

import httpx
from openai import APIConnectionError, APIStatusError, AsyncOpenAI
from pydantic import BaseModel, ValidationError

from app.core.config import Settings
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
            raise InferenceError(
                f"OpenAI rejected the request (HTTP {error.status_code})",
                retryable=error.status_code == 429 or error.status_code >= 500,
            ) from None


class OllamaReply(BaseModel):
    response: str
    prompt_eval_count: int | None = None
    eval_count: int | None = None


class OllamaInference:
    def __init__(self, client: httpx.AsyncClient, settings: Settings) -> None:
        self.client, self.settings = client, settings

    async def generate(
        self, instructions: str, data: str, schema: type[Output]
    ) -> tuple[Output, Usage | None]:
        try:
            response = await self.client.post(
                str(self.settings.ollama_base_url).rstrip("/") + "/api/generate",
                json={
                    "model": self.settings.ollama_model,
                    "system": instructions,
                    "prompt": data,
                    "format": schema.model_json_schema(),
                    "stream": False,
                    "options": {
                        "temperature": 0,
                        "num_predict": self.settings.research_output_tokens,
                        "num_ctx": 12288,
                    },
                },
            )
            response.raise_for_status()
            result = OllamaReply.model_validate_json(response.content)
            usage = None
            if result.prompt_eval_count is not None and result.eval_count is not None:
                usage = Usage(
                    input_tokens=result.prompt_eval_count, output_tokens=result.eval_count
                )
            return schema.model_validate_json(result.response), usage
        except ValidationError:
            raise InferenceError(
                "Model returned an invalid structured response", retryable=True
            ) from None
        except httpx.HTTPStatusError as error:
            status = error.response.status_code
            raise InferenceError(
                f"Ollama rejected the request (HTTP {status})",
                retryable=status >= 500 or status == 429,
            ) from None
        except httpx.RequestError:
            raise InferenceError("Could not connect to Ollama", retryable=True) from None
