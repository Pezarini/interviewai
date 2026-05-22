import {
  GeneratedInterviewTurn,
  GeneratedTurnEvaluation,
  InterviewPromptTurn,
} from './ai.types';
import { StructuredInterviewTurnResponse } from './interview-turn.schema';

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
    source: 'llm',
    evaluation: normalizeTurnEvaluation(parsed, fallback.evaluation),
  };
}

function normalizeTurnEvaluation(
  parsed: StructuredInterviewTurnResponse,
  fallback: GeneratedTurnEvaluation,
): GeneratedTurnEvaluation {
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
    summary: parsed.turn_evaluation?.summary || fallback.summary,
    improvementTip:
      parsed.turn_evaluation?.improvement_tip || fallback.improvementTip,
    // Flow-control fields are no longer produced by the LLM — the backend owns
    // topic switching. Kept on the type/columns but always neutral.
    mainGap: fallback.mainGap,
    suggestedNextIntent: '',
    decisionRationale: '',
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

export interface ThemeScoreInput {
  slug: string;
  label: string;
}

/**
 * Splits the four per-turn dimensions into two candidate-facing scores:
 * - communication = clarity + structure
 * - technicalDepth = depth + relevance
 * Each is a 0-100 mean across answered turns. Returns 0 when there is no data.
 */
export function aggregateDimensionScores(turns: InterviewPromptTurn[]): {
  communication: number;
  technicalDepth: number;
} {
  const answered = turns.filter(
    (turn) => typeof turn.answer === 'string' && turn.answer.trim().length > 0,
  );

  return {
    communication: averageDimension(answered, (turn) => [
      turn.clarityScore,
      turn.structureScore,
    ]),
    technicalDepth: averageDimension(answered, (turn) => [
      turn.depthScore,
      turn.relevanceScore,
    ]),
  };
}

function averageDimension(
  turns: InterviewPromptTurn[],
  pick: (turn: InterviewPromptTurn) => Array<number | null | undefined>,
): number {
  const perTurn = turns
    .map((turn) => {
      const values = pick(turn)
        .map((value) => toFiniteScore(value))
        .filter((value): value is number => value !== null);
      if (values.length === 0) {
        return null;
      }
      return values.reduce((acc, value) => acc + value, 0) / values.length;
    })
    .filter((value): value is number => value !== null);

  if (perTurn.length === 0) {
    return 0;
  }

  const mean = perTurn.reduce((acc, value) => acc + value, 0) / perTurn.length;
  return clampHundredScore(mean * 10);
}

/**
 * One 0-100 score per theme, grouping answered turns by `topicSlug` and
 * reusing the same weighted aggregation as the overall score. Themes with no
 * answered turn are dropped — we never show a score for something not asked.
 */
export function aggregateThemeScores(
  turns: InterviewPromptTurn[],
  themes: ThemeScoreInput[],
): Array<{ theme: string; score: number }> {
  return themes
    .map((theme) => {
      const themeTurns = turns.filter(
        (turn) =>
          turn.topicSlug === theme.slug &&
          typeof turn.answer === 'string' &&
          turn.answer.trim().length > 0,
      );
      return {
        theme: theme.label,
        score: aggregateTurnScores(themeTurns),
        answered: themeTurns.length,
      };
    })
    .filter((entry) => entry.answered > 0 && entry.score !== null)
    .map((entry) => ({ theme: entry.theme, score: entry.score as number }));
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
