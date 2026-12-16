# InterviewAI

[![CI](https://github.com/Pezarini/interviewai/actions/workflows/ci.yml/badge.svg)](https://github.com/Pezarini/interviewai/actions/workflows/ci.yml)

**InterviewAI** is an interview practice and resume analysis app. It has two features:

- **AI interview simulation**: text-based mock interviews (`BEHAVIORAL`, `TECHNICAL` or `CULTURAL`) driven by a role catalog (`backend-java`, `backend-node`, `devops`, `frontend-react`, `mobile`). Every answer gets a 0–10 evaluation, and each session ends with a feedback report.
- **Resume Intelligence**: a multi-stage pipeline that compares a resume (PDF/DOCX, up to 10 MB) with a job description. It produces a fit diagnosis, gaps and grounded recommendations. You accept, edit or ignore each recommendation and turn the results into versioned resumes that you can export to DOCX or PDF.

## Repository layout

| Folder | What it is |
| --- | --- |
| [`api/`](api) | NestJS API with Prisma and PostgreSQL. |
| [`web/`](web) | Next.js 14 frontend (React 18, Tailwind). |

Each folder has its own `package.json` and lockfile. Unless stated otherwise, source paths in this document such as `src/...` are inside `api/`.

## Bring your own OpenAI key

This repository is meant to run on your own machine or your own server, with **your own OpenAI API key**. Whoever runs it pays for their own usage. The project does not provide or share any key.

## Architecture

```mermaid
flowchart LR
    FE[Frontend] -->|JWT| API

    subgraph API[NestJS API]
        AUTH[auth<br/>signup / signin, JWT guard]
        USER[user / onboarding]
        INT[interviews<br/>role catalog + planner]
        RES[resume]
        RI[resume-intelligence<br/>pipeline, versions, export]
        AI[ai<br/>prompts, LLM client, fallback, scoring]
    end

    INT --> AI
    INT --> RES
    RI -->|requestJson| AI
    AI --> OPENAI[(OpenAI Chat Completions)]
    API --> DB[(PostgreSQL via Prisma)]
```

| Module | Responsibility |
| --- | --- |
| `auth` | Email/password signup and signin (bcrypt), JWT issuance. Guards accept tokens signed with `NEXTAUTH_SECRET` or `JWT_SECRET`. |
| `user`, `onboarding` | User profile and onboarding data. |
| `interviews` | Interview sessions: role catalog, interview plan, topic progression, turn persistence. |
| `ai` | Prompt loading (`src/prompts/`), OpenAI client, turn schema validation, deterministic fallback, score aggregation and feedback grounding. |
| `resume` | Resume upload and resume context for interviews. |
| `resume-intelligence` | Analysis pipeline, recommendation decisions, evidence investigation, resume versions and DOCX/PDF export. |

Requests are rate-limited globally per user (100 requests/minute) by `UserThrottlerGuard`.

### Resume Intelligence pipeline

The backend orchestrates the pipeline. The frontend creates an analysis and polls `GET /resume-intelligence/analyses/:id/status`; it never talks to the LLM. Stages in the same level run in parallel, and each stage run is persisted (`resume_analysis_stage_runs`), so a failed analysis can be retried with `POST /analyses/:id/retry` and only the missing stages run again.

```mermaid
flowchart TD
    A[POST /analyses] --> J[1. JOB_EXTRACTION<br/>LLM]
    A --> R[2. RESUME_EXTRACTION<br/>LLM or cache]
    J --> E[3. EVIDENCE_MATCHING<br/>deterministic + optional LLM assist]
    R --> E
    E --> G[4. GAP_DETECTION<br/>deterministic score + LLM narrative]
    G --> REC[5. RECOMMENDATION<br/>LLM, grounding enforced]
    REC --> F[Finalization: READY<br/>fit label, diagnosis, recommendations]
    F -.on demand.-> RW[6. RESUME_REWRITE<br/>100% deterministic]
    RW -.-> V[Versions V1 ORIGINAL, V2..Vn]
    V -.-> X[Export DOCX / PDF<br/>generated in memory, never stored]
```

Key rules of the pipeline:

- **Every LLM output is validated with zod.** Invalid output triggers a corrective retry that sends the schema errors back to the model, with at most 3 calls per stage.
- **Grounding.** Quoted excerpts survive only if they are found in the source text (normalized substring or token overlap ≥ 0.7). Resume bullets that are not present in the raw resume are dropped, and recommendations whose excerpts are not found in the job or resume are discarded.
- **Deterministic where possible.** Evidence matching, fit scoring (`must` = 3, `nice` = 1; `strong` = 1.0, `partial` = 0.5) and resume rewriting are pure functions. If the narrative or recommendation call fails, the pipeline falls back to deterministic templates, so the result is never empty.
- **The user is in control.** Only `ACCEPTED` or `EDITED` recommendations are applied, and edited text is used verbatim. Versions are never overwritten.

See [`src/modules/resume-intelligence/PIPELINE.md`](api/src/modules/resume-intelligence/PIPELINE.md) for the stage-by-stage contracts (in Portuguese).

## Technical decisions

### The backend planner controls the interview, the LLM only phrases and evaluates

When an interview is created, `InterviewPlannerService` builds a plan from the role catalog and the candidate's seniority. The plan lists the topics with their guidance, angle, scenario and follow-up strategy, and caps each topic at 2 questions (breadth-first). After each answer, `advancePlanAfterAnswer` decides whether to stay on the topic, move to the next one or finish. It turns that decision into a **directive** that is sent to the LLM.

The LLM receives that directive every turn and has two jobs: write a natural interviewer message for the given topic, and score the previous answer. The system prompt (`src/prompts/interviews/base.md`) states this explicitly: the model never decides to stay longer on a topic, switch topics or end the interview.

Why:

- **Predictable coverage.** Every interview covers the planned topics for the role and seniority, instead of drifting wherever the conversation goes.
- **Testable logic.** Topic progression, angle selection and score aggregation are plain functions with unit tests. Nothing in the flow depends on model behavior.
- **Resilience against model failures.** If the OpenAI call fails (API or network error) or returns empty or invalid JSON, `InterviewFallbackService` produces a turn that still follows the directive. The interview keeps going; only the natural phrasing is lost. In Resume Intelligence, calls also time out after 60 seconds and are retried, and the narrative and recommendation stages fall back to deterministic templates (see [ADR 004](api/docs/adr/004-deterministic-fallback.md)).
- **Bounded cost and length.** The backend caps sessions at 20 turns as a safety net. The LLM context is windowed: one short summary per covered topic instead of the whole transcript.

The same principle drives Resume Intelligence: the backend orchestrates, deterministic code decides, and the LLM only extracts and writes text that is then validated.

### Architecture Decision Records

- [ADR 001: The backend planner controls the interview; the LLM only phrases and evaluates](api/docs/adr/001-backend-planner-controls-interview.md)
- [ADR 002: LLM output validated with zod and a corrective retry](api/docs/adr/002-zod-validation-with-corrective-retry.md)
- [ADR 003: Grounding of quoted excerpts](api/docs/adr/003-excerpt-grounding.md)
- [ADR 004: Deterministic fallback when the model fails](api/docs/adr/004-deterministic-fallback.md)

## Roadmap

Planned (not implemented yet):

- RAG over the candidate's experience (pgvector), matched to the job description, with retrieval quality measured by recall@k.
- LLM-as-judge evals on a golden set, running in CI.
- Cost and latency tracking per session.

## Getting started

### Run everything with Docker

You need Docker with Compose v2 and your own OpenAI API key.

```bash
git clone https://github.com/Pezarini/interviewai.git
cd interviewai
cp .env.example .env          # then paste your OPENAI_API_KEY into .env
docker compose up --build
```

Open <http://localhost:3000> and sign in with the demo user, or create your own account. The API listens on <http://localhost:3005>.

| Demo e-mail | Demo password |
| --- | --- |
| `demo@example.com` | `demo1234` |

The landing and pricing pages are off by default, so the root opens the sign-in page. Set `NEXT_PUBLIC_ENABLE_MARKETING=true` in `.env` and rebuild to turn them on.

The demo user comes with a finished interview with its feedback report and a finished resume analysis. All of it is made up and seeding it does not call OpenAI. Set `SEED_DEMO=false` in `.env` to skip it.

This starts PostgreSQL, the API and the web app. Migrations run on startup. The JWT secret is generated on the first run and kept in a Docker volume; the database is only reachable inside the Compose network. Both published ports are bound to `127.0.0.1`. If a port is taken, set `WEB_PORT` or `API_PORT` in `.env`. `docker compose down` keeps your data; `docker compose down -v` deletes the database and the secret.

This Compose file is meant for running the project on your own machine, not for production.

### Run each app without Docker

You need Node.js 20 or newer and a PostgreSQL database.

```bash
cd api
cp .env.example .env          # then fill in the values, including OPENAI_API_KEY
npm ci
npx prisma generate           # generate the database client
npx prisma migrate dev        # apply migrations to your database
npm run start:dev
```

```bash
cd web
npm ci
npm run dev
```

Optional: to create the demo user without Docker, run `npm run build && node dist/seed/demo-seed.js` inside `api/`.

## Environment variables

These are the API variables. With Docker Compose you only need `OPENAI_API_KEY`; the rest is set for you.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string. |
| `JWT_SECRET` | Yes* | — | Secret used to sign and verify JWTs. |
| `NEXTAUTH_SECRET` | Yes* | — | Takes precedence over `JWT_SECRET` when set. *At least one of the two is required. |
| `PORT` | No | `3005` | HTTP port. |
| `NEXT_PUBLIC_APP_URL` | No | `http://localhost:3000` | Frontend origin allowed by CORS. |
| `OPENAI_API_KEY` | Yes | — | Your own OpenAI API key. |
| `OPENAI_MODEL` | No | `gpt-4o-mini` | Model used for interviews and as the pipeline fallback. |
| `RESUME_INTELLIGENCE_MODEL` | No | `OPENAI_MODEL` | Model used by the Resume Intelligence pipeline. |
| `RI_EVIDENCE_LLM_ASSIST` | No | `on` | `on` / `off`: LLM assist in the evidence matching stage. |
| `FEEDBACK_GROUNDING_MODE` | No | `shadow` | `shadow` / `off`: deterministic grounding check of the qualitative feedback. |

What is checked at startup: the app refuses to start without `JWT_SECRET` or `NEXTAUTH_SECRET`, and it needs a reachable database at `DATABASE_URL`. `OPENAI_API_KEY` is **not** checked at startup, so the app does start without it, but it does not work properly: interview turns and feedback come out as generic fallback text, Resume Intelligence analyses fail at the first extraction stage, and job field suggestions come back empty.

## Tests

```bash
cd api
npm test          # unit tests (Jest)
npm run test:cov  # with coverage
```

The suite has **289 unit tests in 38 test files**, all passing. They cover the interview planner and topic progression, scoring and feedback grounding, every deterministic step of the pipeline, the zod schemas, the services and the DOCX/PDF export.

## Links

- Security policy: [SECURITY.md](SECURITY.md)
- License: [GNU Affero General Public License v3.0](LICENSE) (`AGPL-3.0-only`)
