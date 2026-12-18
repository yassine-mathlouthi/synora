# Synora

**Intelligence that works together.**

Synora is an open-source business research workspace. Submit a question about a market, company, or business idea. A LangGraph workflow delegates work to specialized agents, checks the claims they produce, and assembles a report with recommendations, source excerpts, and gaps. The workflow canvas shows actual execution events, including retries and a possible follow-up investigation.

Synora is designed for **local, single-user evaluation**. It is not a substitute for due diligence, legal advice, or primary market research.

## Screenshots

**Overview** — Start an investigation and track recent runs, token usage, and estimated API spend in euros.

![Synora dashboard with a research prompt, workspace metrics, and recent activity](docs/screenshots/overview.png)

**Research report** — In this example, the agents found too little evidence to recommend launching a shared cargo bike service in mid-sized French cities. The report shows which claims have support and what still needs investigation.

![Cargo bike market report showing the recommendation, three supported claims, two supporting sources, and 22 research gaps](docs/screenshots/report.png)

**Agent workflow** — Follow the same investigation from planning through four parallel research tasks, verification, and the final recommendation.

![Workflow graph showing all seven agents completed, with source counts and execution times](docs/screenshots/workflow.png)

## What you can do

| Area | What is available |
| --- | --- |
| Research brief | Research question, target market, decision, depth, optional industry and context, and example briefs. |
| Live workflow | Actual agent states, dependency edges, activities, durations, retries, reported token counts, and collected sources. Pan, zoom, fit, expand, or inspect an agent. |
| Evidence dashboard | Executive recommendation, suggested next steps, specialist findings, evidence coverage, unresolved gaps, and an excerpt drawer with links to the originals. |
| Financial scenarios | For investigations that include the Financial agent, enter your own assumptions and see a 12-month cash projection, chart, table, and break-even. Calculations run in the browser without a model call. |
| Research history | Search, filter, reopen, rename, cancel, rerun as a new project, or delete completed/failed/cancelled investigations. |
| OpenAI usage | Overview and Settings show estimated spend in euros based on this workspace's token usage. This is separate from your OpenAI credit balance. |
| Settings | Choose light, dark, or system mode. The OpenAI model and key are set on the server. |

## Quick start with Docker Compose

Prerequisites: Docker Engine or Docker Desktop with Compose v2 and an OpenAI API key with API billing enabled.

```sh
cp .env.example .env
```

1. In `.env`, replace `POSTGRES_PASSWORD` and the corresponding password in `DATABASE_URL`. Keep `db` as the database hostname. Choose a URL-safe password or percent-encode it in `DATABASE_URL`.
2. Set `OPENAI_API_KEY` in `.env`. Leave `OPENAI_MODEL=gpt-6-luna` for the low-cost default.
3. Start the stack:

```sh
docker compose up --build
```

Open **http://localhost:3000**. The API is at **http://localhost:8000**, with [interactive API docs](http://localhost:8000/docs) and a [database readiness check](http://localhost:8000/health). Compose waits for PostgreSQL, applies Alembic migrations in the API container, and waits for the API before starting the web container. Published ports bind to `127.0.0.1`.

`docker compose down` stops the stack and retains data. `docker compose down -v` also deletes the local database volume. Changing the PostgreSQL initialization password in `.env` does not update an existing volume's database password.

### OpenAI and spending controls

OpenAI is the only inference service. The default, [`gpt-6-luna`](https://developers.openai.com/api/docs/models/gpt-6-luna), is a low-cost model for tasks such as extraction and synthesis. It runs with reasoning disabled, a 1,500-output-token cap per call, and no automatic retries by default. Focused depth limits specialist calls, and source retrieval uses the public Wikimedia API instead of paid OpenAI search tools. There is no fallback to a more expensive model. API billing is separate from a Codex or ChatGPT subscription.

The Overview uses the documented GPT-6 Luna standard rates (per million tokens: $0.10 input, $0.01 cached input, $0.125 cache writes, $0.50 output). The estimate includes only responses with usage reported to this installation after metering was added, and persists when you delete a research project. Unknown model pricing is excluded and flagged. Calls with lost responses, usage from other apps, and any account discounts or surcharges may differ from the estimate. Check the [OpenAI usage dashboard](https://platform.openai.com/usage) for account-level totals.

### Run natively for development

You need Python 3.12 (via `uv`), Node.js 22+, and PostgreSQL. You can run only the database in Docker (`docker compose up -d db` after configuring the root `.env`), or use a native PostgreSQL installation.

In one terminal:

```sh
cd backend
cp .env.example .env
# Set DATABASE_URL for your database (localhost when using Compose only for db),
# and set OPENAI_API_KEY in this backend .env.
uv sync --locked --python 3.12
uv run alembic upgrade head
uv run uvicorn app.main:create_app --factory --reload --port 8000
```

In a second terminal:

```sh
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

Start with an example brief and leave depth at **Focused** for a quick, low-cost first run. Watch the planner delegate in the workspace, then open the report and inspect a source. Obscure or very recent information often cannot be supported by this release's source connector.

## Architecture

```mermaid
flowchart LR
    User[Browser] --> Web[Next.js workspace]
    Web -->|REST commands and report queries| API[FastAPI]
    API -->|SSE progress and replay| Web
    API --> Jobs[Single-process execution manager]
    Jobs --> Graph[LangGraph research workflow]
    Graph -->|Structured JSON| OpenAI[OpenAI Responses API]
    Graph -->|Fixed-host search| Wiki[Wikimedia REST API]
    API --> Repository[SQLAlchemy repository]
    Jobs --> Repository
    Repository --> DB[(PostgreSQL)]
```

The backend is a modular monolith, not a collection of agent services. `app/api` owns HTTP and SSE; `app/services` owns execution slots and cancellation; `app/workflows` owns graph topology and typed state; `app/agents` holds prompts; `app/providers` and `app/tools` wrap external services; `app/repositories` owns database queries. Pydantic validates user briefs, external responses, and model outputs. Alembic manages the PostgreSQL schema; research requests, reports and event payloads use JSONB.

The frontend uses Next.js App Router, strict TypeScript, Tailwind, a shadcn-style button primitive, Lucide, TanStack Query, React Flow, Recharts, and Motion. Feature code lives under `frontend/src/features/research`. REST manages project state, while the browser's native `EventSource` drives the canvas. The frontend does not call inference or research providers directly.

### How agents collaborate

```mermaid
flowchart TD
    Brief[Structured research brief] --> Planner[Planner: scope and select specialists]
    Planner -->|If selected| Market[Market: demand, trends and segments]
    Planner -->|If selected| Competitor[Competitor: players and positioning]
    Planner -->|If selected| Finance[Financial: costs and revenue drivers]
    Planner -->|If selected| Risk[Risk: exposure and mitigations]
    Market --> Verifier[Verification: check claims against excerpts]
    Competitor --> Verifier
    Finance --> Verifier
    Risk --> Verifier
    Verifier -->|At most one follow-up| Refine[Selected specialist: targeted research]
    Refine --> Verifier
    Verifier -->|No follow-up or budget used| Strategy[Strategy: recommendation and next steps]
    Strategy --> Report[Structured report and source index]
```

The planner selects up to two specialists in Focused mode or four in Standard mode. LangGraph runs selected specialist tasks in parallel and joins their typed results before verification. Public requests are spaced out even when inference runs in parallel. The verifier reviews facts as supported, unsupported, or conflicting. Facts with no valid retrieved source ID are excluded; facts without a verifier verdict remain unassessed. Only facts marked supported are passed to Strategy as factual input. Estimates and assumptions are presented separately as hypotheses. A specialist or verification failure can leave a partial report with visible gaps; a planner failure prevents the workflow from starting.

### How live events and replay work

```mermaid
sequenceDiagram
    participant UI as Browser
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Run as LangGraph run
    UI->>API: POST /research
    API->>DB: Insert queued run
    API-->>UI: 201 with project ID
    API->>Run: Start background task
    UI->>API: GET /research/{id}/events
    loop During execution
        Run->>DB: Persist an agent activity
        API->>DB: Read events after cursor
        API-->>UI: SSE agent event plus ID
    end
    Run->>DB: Save terminal status and report
    API-->>UI: SSE finished event
    UI->>API: GET /research/{id}
    API-->>UI: Report or terminal error
    Note over UI,API: Reconnects resume from Last-Event-ID; reopening replays from the start.
```

Event writes are serialized per run so a cursor cannot skip an uncommitted event. The execution manager caps concurrency at two runs. Cancellation persists the cancelled status and then cancels the owning task. A process restart marks incomplete work as interrupted; it does not claim to resume model calls. Model requests already sent before cancellation may still incur provider cost.

### Evidence and privacy

- The public connector queries the **English Wikipedia search API** for excerpts with a descriptive user agent, a result cap, throttling, and `429` backoff. It does not fetch model-supplied URLs or follow redirects. Results are deduplicated by Wikimedia page ID.
- The verifier is another model reviewing excerpts, **not** an independent fact-checking service. Wikipedia search excerpts are classified as secondary reference evidence. No confidence score is inferred, and unsupported findings are not treated as verified facts. Read the original source before acting.
- Excerpts are untrusted text. The application renders them as plain React text, supplies them as data to the agents, checks citations against retrieved IDs, and never allows those excerpts to change network destinations. These controls reduce risk; they do not make model outputs trustworthy by default.
- PostgreSQL stores submitted briefs, results and execution events. OpenAI receives research inputs and the excerpts needed for selected tasks. Synora also sends query keywords to public search, so avoid entering confidential or sensitive data.
- No API secret is sent to the browser. CORS is **not** authentication. This stack has no user accounts, per-user quotas, TLS, or tenant isolation. Do not publish the ports or grant untrusted users access. Use one API worker until execution ownership and restart recovery are redesigned.

## Configuration reference

| Variable | Meaning |
| --- | --- |
| `DATABASE_URL` | Required SQLAlchemy URL with the `postgresql+asyncpg` scheme. Use `db` in Compose, `localhost` for a native API connecting to a local database. |
| `CORS_ORIGINS` | JSON array of exact browser origins. Default: `["http://localhost:3000"]`. |
| `NEXT_PUBLIC_API_URL` | API URL reachable from the browser, not a Docker service name. Set before building the frontend. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Backend-only key and model. The API server requires a key at startup. Default model: `gpt-6-luna`. |
| `RESEARCH_TIMEOUT_SECONDS` | Max duration for the graph, including retries and retrieval. Default: 300 seconds. |
| `RESEARCH_MAX_RETRIES` | Extra attempts per retryable inference call. Default: 0, maximum: 2. |
| `RESEARCH_OUTPUT_TOKENS` | Max output tokens per model call. Default: 1,500. Graph topology and input sizes bound the number and scope of calls. |
| `RESEARCH_USER_AGENT` | Descriptive public research client identity; include a contact URL. |

The root example is for Compose. A separate backend example is used for direct Python runs, and the frontend example contains only the public URL. Keep actual `.env` files out of Git. Inspect the composed config with `docker compose config --quiet`; plain `docker compose config` may print credentials.

## API reference

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Check connectivity to PostgreSQL. |
| `GET` | `/research` | List projects; optional `q`, `status`, and `offset`. |
| `GET` | `/research/usage` | Recorded OpenAI token counts and estimated USD spend. |
| `POST` | `/research` | Validate a brief and queue a run. |
| `GET`, `PATCH`, `DELETE` | `/research/{id}` | Read, rename, or delete an inactive project. |
| `POST` | `/research/{id}/cancel` | Cancel a queued or running project. |
| `POST` | `/research/{id}/rerun` | Submit the original brief as a new project. |
| `GET` | `/research/{id}/events` | Replay and stream agent activities until the `finished` event. |

## Verification and troubleshooting

```sh
(cd backend && uv run ruff format --check . && uv run ruff check . && uv run mypy app migrations)
(cd frontend && npm run lint && npm run typecheck && npm run build)
docker compose --env-file .env.example config --quiet
```

During development, PostgreSQL migrations, real Wikimedia retrieval, the workflow's parallel execution and refinement, SSE replay, history actions, and the responsive workspace were exercised manually. Model responses were simulated for repeatable checks without using paid credits. No simulated responses or report data are included in the application.

- **Browser cannot reach API:** Check `http://localhost:8000/health`, the frontend's build-time API URL, and the exact origin configured in CORS. For a browser on another device, the default loopback addresses are intentionally inaccessible.
- **PostgreSQL unavailable:** Check the database URL host, password, and port. Run `alembic upgrade head` after configuration changes or a fresh native database.
- **OpenAI unavailable:** Check the server-side `OPENAI_API_KEY`, project billing, API quota, and access to the configured `OPENAI_MODEL`. A key is not included with a Codex subscription.
- **Few sources or no supported claims:** Broaden the question or try an independently verifiable industry topic. A sparse report is preferable to invented evidence.

## Limits and next steps

This release does not have primary-source connectors, structured competitor pricing/feature matrices, audited market time series, or regulatory datasets. Financial projections are hypothetical and not persisted. History counts on the Overview cover the most recent 30 projects, not lifetime usage. The next priorities are **primary-source research connectors**, **richer typed competitor and risk data**, and **durable execution checkpoints**. Authentication and abuse controls are prerequisites before hosting a shared instance. MCP, semantic retrieval, and distributed workers are intentionally deferred.

Released under the [MIT license](LICENSE).
