# ADR 001: The backend planner controls the interview; the LLM only phrases and evaluates

- **Status:** Accepted
- **Date:** 2026-05-20

## Context

In the first version, the LLM drove the interview. The system prompt told it to "decide the best next move", pick a `next_intent` and decide when to finish. The prompt then had to add rules against repetitive probing ("do not ask multiple consecutive questions that seek the same missing detail"), because the model decided both what to cover and when to stop. Coverage depended on the conversation, not on the role or seniority being assessed.

## Decision

The backend owns the structure of the interview:

- When an interview is created, `InterviewPlannerService` builds a plan from the role catalog (`src/modules/interviews/catalog/roles/*.json`) and the candidate's seniority: the topics, each with guidance, a selected angle, scenario and follow-up strategy, capped at 2 questions per topic (breadth-first).
- After each answer, `advancePlanAfterAnswer` decides whether to stay on the topic, move on or finish, and `buildDirective` turns that into a directive for the LLM.
- The LLM receives the directive every turn and does two things: phrase the interviewer message for the given topic, and score the previous answer from 0 to 10. The prompt (`src/prompts/interviews/base.md`) says it never decides to stay longer, switch topics or finish.
- Any `next_intent` / `should_finish` fields in the model's answer are tolerated for backward compatibility and ignored (`interview-turn.schema.ts`).
- A session is force-completed at 20 turns as a safety net.

## Alternatives considered

- **LLM-driven flow** (the previous version): the model chooses the next intent and when to finish, guided only by prompt rules. It was replaced by this decision.

## Consequences

- Every interview covers the planned topics for the role and seniority.
- Progression, angle selection and scoring are plain functions with unit tests (`interview-planner.service.spec.ts`, `topic-progression.spec.ts`, `angle-selection.spec.ts`).
- The flow keeps working without the model: the deterministic fallback follows the same directive (see [ADR 004](004-deterministic-fallback.md)).
- The LLM context stays small: one short summary per covered topic instead of the whole transcript.
- Adding a role means writing a catalog JSON file, not changing prompts. The flip side: the interview cannot follow an unexpected but interesting thread beyond the topic's question cap.
