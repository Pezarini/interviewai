# ADR 003: Grounding of quoted excerpts

- **Status:** Accepted
- **Date:** 2026-06-02 (feedback, shadow mode); 2026-07-14 (Resume Intelligence, enforced)

## Context

The product shows the user quotes as evidence: a sentence from the job description, a bullet from their resume, a phrase from their interview answer. A model can produce a quote that sounds right but is not in the source. For a resume tool this is the worst failure: the user could end up claiming something they never wrote, or trusting a gap analysis based on text that does not exist.

## Decision

Quotes are checked against the canonical source text before they are used. Matching is deliberately simple: a normalized substring match first, then a token-overlap fallback that requires at least 70% of the quote's significant tokens to appear in the source.

- **Resume Intelligence (enforced).** `deterministic/excerpt-grounding.ts` checks the corpus that each excerpt must come from:
  - Resume extraction: every bullet and the summary must exist in the raw resume text. Items that fail are dropped before ids are assigned, so hallucinated content never enters the canonical resume.
  - Evidence matching assist: each LLM claim is re-checked; only grounded claims are accepted.
  - Recommendations: an item survives only if its `jobExcerpt` is in the job description and, when evidence is claimed, its `resumeExcerpt` is in the raw resume. When `evidenceFound` is false, `resumeExcerpt` is forced to null.
  - Dropped items are counted in the stage output (`grounding`, `droppedReasons`).
- **Interview feedback (shadow).** `src/modules/ai/feedback-grounding.ts` checks the qualitative feedback against the candidate's own answers only (never the interviewer's questions). It reports but does not change the feedback. `FEEDBACK_GROUNDING_MODE` is `shadow` by default or `off`.

## Alternatives considered

- **Shadow vs. enforce.** Both modes exist in the code base. Shadow mode measures the problem without changing what users see; it is used for interview feedback. Enforce mode drops what fails; it is used wherever the output can end up in the user's resume.
- **Semantic matching.** The matcher is documented as "intentionally dumb … no NLP, no embeddings, no external libraries": a quote must actually be in the text, not merely mean something similar.

## Consequences

- Every excerpt shown in Resume Intelligence can be traced to its source text.
- Paraphrased quotes are dropped, so some output is lost. The deterministic fallbacks keep the screens from being empty (see [ADR 004](004-deterministic-fallback.md)).
- The matcher is pure and tested (`excerpt-grounding.spec.ts`, `prose-grounding.spec.ts`, `feedback-grounding.spec.ts`).
