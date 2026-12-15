# ADR 002: LLM output validated with zod and a corrective retry

- **Status:** Accepted
- **Date:** 2026-07-14

## Context

The Resume Intelligence pipeline chains several LLM stages, and each stage reads the previous stages' persisted output. A malformed or partially wrong output would propagate to every following stage and into the user's resume. The model is asked for JSON (`response_format: json_object`), but that does not guarantee the shape, the enums or the limits the next stage depends on.

## Decision

Every LLM call in the pipeline goes through `RiLlmService.requestValidated(schema, …)` (`src/modules/resume-intelligence/pipeline/ri-llm.service.ts`):

1. The response is parsed and validated against a zod schema (`pipeline/schemas/*.schema.ts`).
2. A network error, HTTP error or a 60-second timeout is retried after a 500 ms backoff.
3. Invalid JSON or a schema violation triggers a **corrective retry**: the next call includes an excerpt of the previous output and a summary of the zod issues, so the model can fix its own answer.
4. At most 3 calls per stage. When they are exhausted, a `StageExecutionError` marks the stage as FAILED, and it can be retried through `POST /resume-intelligence/analyses/:id/retry`.

Only validated output is persisted in the stage run. The model never emits ids: ids are assigned deterministically after validation (`assignResumeContentIds`, `req-1..n`).

## Alternatives considered

- **Parse and fill in defaults, without a schema or retry.** This is what the interview flow still does (`parseStructuredInterviewTurnResponse` and `normalizeInterviewTurnResponse`): missing fields are filled from the fallback turn. It fits a single conversational turn, where a default is harmless, but not a multi-stage pipeline where a bad value is reused downstream.

## Consequences

- Downstream stages and the UI can rely on the persisted shapes.
- The schemas are tested on their own (`schemas.spec.ts`).
- A bad answer costs up to 2 extra calls; the cap bounds cost and latency.
- Persistent failures surface as a FAILED stage with an error message instead of corrupt data.
