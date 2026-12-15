# ADR 004: Deterministic fallback when the model fails

- **Status:** Accepted
- **Date:** 2026-03-24

## Context

Every user-facing flow depends on an external model that can fail: the API can return an error, the network can fail, or the response can be empty or invalid JSON. A user in the middle of a mock interview, or waiting for a resume analysis, should not be left with an error screen when the system can still give an honest answer.

## Decision

Where the backend can produce a correct result without the model, it does so with a deterministic fallback, and it logs a warning:

- **Interview turns** (`InterviewFallbackService`): when the OpenAI call fails or returns empty or invalid JSON, a fallback turn is built from the same backend directive (topic, opening, closing). The interview keeps going with the planned topics; only the natural phrasing is lost. Fields missing from a partial model answer are filled from the fallback.
- **Interview feedback:** every numeric score is computed deterministically from the per-turn scores; the model only writes the qualitative text, with a fallback when it fails.
- **Resume Intelligence:**
  - Gap detection: if the narrative call fails, a templated narrative is used (`narrativeSource: 'deterministic'`). The fit score, label and gap ranking are always deterministic.
  - Recommendations: if the call fails or no item survives grounding, templated recommendations are built from the top 3 deterministic gaps, marked with `evidenceFound: false`.
  - Evidence matching: if the LLM assist fails, the stage keeps the purely deterministic result.

## Alternatives considered

- **Fail the step.** This is what the job and resume extraction stages do on purpose: they have no fallback, because "failing is better than poisoning the pipeline with invented requirements" (`PIPELINE.md`). The stage is marked FAILED and can be retried. A fallback is only used where a deterministic answer is still truthful.

## Consequences

- The interview and the analysis screens keep working through model failures, and the fallback output never invents facts.
- The fallback text is generic, so quality drops when it is used. The `model` field of a stage run is null when the output is deterministic, so this is visible in the data.
- The fallback is a protection against model failures, not a way to run without a key: the extraction stages of Resume Intelligence require the OpenAI API.
