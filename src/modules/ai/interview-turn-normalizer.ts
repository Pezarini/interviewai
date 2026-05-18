import {
  GeneratedInterviewTurn,
  GeneratedTurnEvaluation,
  InterviewPromptTurn,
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

/**
 * Aggregates per-turn scores (clarity/depth/relevance/structure, each 0-10)
 * into a single 0-100 score across all answered turns that have any score data.
 * Returns null when no turn has usable score data.
 *
 * Weights: depth and relevance count 1.5x — they measure what actually matters
 * in a technical interview. Clarity and structure are more sensitive to writing
 * style and weigh 1x.
 */
export function aggregateTurnScores(turns: InterviewPromptTurn[]): number | null {
  const scored = turns
    .filter((turn) => typeof turn.answer === 'string' && turn.answer.trim().length > 0)
    .map((turn) => computeWeightedTurnScore(turn))
    .filter((score): score is number => score !== null);

  if (scored.length === 0) {
    return null;
  }

  const mean = scored.reduce((acc, value) => acc + value, 0) / scored.length;
  return clampHundredScore(mean * 10);
}

function computeWeightedTurnScore(turn: InterviewPromptTurn): number | null {
  const clarity = toFiniteScore(turn.clarityScore);
  const depth = toFiniteScore(turn.depthScore);
  const relevance = toFiniteScore(turn.relevanceScore);
  const structure = toFiniteScore(turn.structureScore);

  if (clarity === null && depth === null && relevance === null && structure === null) {
    return null;
  }

  return ((clarity ?? 0) + (depth ?? 0) * 1.5 + (relevance ?? 0) * 1.5 + (structure ?? 0)) / 5;
}

function toFiniteScore(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.min(Math.max(value, 0), 10);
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
