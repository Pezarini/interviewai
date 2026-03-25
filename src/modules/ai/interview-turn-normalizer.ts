import {
  GeneratedInterviewTurn,
  GeneratedTurnEvaluation,
} from './ai.types';
import { StructuredInterviewTurnResponse } from './interview-turn.schema';
import { isValidInterviewIntent } from './interview-intents';

interface NormalizeInterviewTurnInput {
  parsed: StructuredInterviewTurnResponse;
  fallback: GeneratedInterviewTurn;
}

export function normalizeInterviewTurnResponse(
  input: NormalizeInterviewTurnInput,
): GeneratedInterviewTurn {
  const { parsed, fallback } = input;

  return {
    interviewerMessage:
      parsed.interviewer_message?.trim() || fallback.interviewerMessage,
    shouldFinish: parsed.should_finish ?? false,
    source: 'llm',
    evaluation: normalizeTurnEvaluation(parsed, fallback.evaluation),
  };
}

function normalizeTurnEvaluation(
  parsed: StructuredInterviewTurnResponse,
  fallback: GeneratedTurnEvaluation,
): GeneratedTurnEvaluation {
  const nextIntent = parsed.internal_assessment?.next_intent;

  return {
    clarityScore: resolveScore(
      parsed.turn_evaluation?.clarity_score,
      fallback.clarityScore,
    ),
    depthScore: resolveScore(parsed.turn_evaluation?.depth_score, fallback.depthScore),
    relevanceScore: resolveScore(
      parsed.turn_evaluation?.relevance_score,
      fallback.relevanceScore,
    ),
    structureScore: resolveScore(
      parsed.turn_evaluation?.structure_score,
      fallback.structureScore,
    ),
    summary:
      parsed.turn_evaluation?.summary || fallback.summary,
    improvementTip:
      parsed.turn_evaluation?.improvement_tip || fallback.improvementTip,
    mainGap:
      parsed.internal_assessment?.main_gap || fallback.mainGap,
    suggestedNextIntent:
      isValidInterviewIntent(nextIntent) ? nextIntent : fallback.suggestedNextIntent,
    decisionRationale:
      parsed.internal_assessment?.decision_rationale || fallback.decisionRationale,
  };
}

export function clampHundredScore(score: number): number {
  return Math.min(Math.max(Math.round(score), 0), 100);
}

function resolveScore(score: number | undefined, fallback: number): number {
  if (typeof score !== 'number' || !Number.isFinite(score)) {
    return fallback;
  }

  return clampScore(score);
}

function clampScore(score: number): number {
  return Math.min(Math.max(Math.round(score), 0), 10);
}
