import { FeedbackPriority, FeedbackQualitative } from './ai.types';

/**
 * Structured LLM response for an interview turn.
 *
 * The LLM no longer drives interview flow: any `next_intent` / `should_finish`
 * fields are tolerated for backward compatibility but ignored — the backend
 * owns topic switching and finishing.
 */
export interface StructuredInterviewTurnResponse {
  interviewer_message?: string;
  turn_evaluation?: {
    clarity_score?: number;
    depth_score?: number;
    relevance_score?: number;
    structure_score?: number;
    summary?: string;
    improvement_tip?: string;
  };
}

export function parseStructuredInterviewTurnResponse(
  content: string | null,
): StructuredInterviewTurnResponse | null {
  if (!content) {
    return null;
  }

  try {
    const parsed = JSON.parse(content) as StructuredInterviewTurnResponse;
    if (typeof parsed?.interviewer_message !== 'string' || !parsed.interviewer_message.trim()) {
      return null;
    }

    return {
      interviewer_message: parsed.interviewer_message,
      turn_evaluation: {
        clarity_score: asNumber(parsed.turn_evaluation?.clarity_score),
        depth_score: asNumber(parsed.turn_evaluation?.depth_score),
        relevance_score: asNumber(parsed.turn_evaluation?.relevance_score),
        structure_score: asNumber(parsed.turn_evaluation?.structure_score),
        summary: asString(parsed.turn_evaluation?.summary),
        improvement_tip: asString(parsed.turn_evaluation?.improvement_tip),
      },
    };
  } catch {
    return null;
  }
}

/**
 * Parses the qualitative half of the feedback returned by the LLM. Scores are
 * never read from here — the backend computes them deterministically.
 * Returns null when the JSON is unusable so the caller can fall back.
 */
export function parseFeedbackQualitative(
  content: string | null,
): FeedbackQualitative | null {
  if (!content) {
    return null;
  }

  let parsed: any;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object') {
    return null;
  }

  const headline = asString(parsed.headline).trim();
  if (!headline) {
    return null;
  }

  return {
    headline,
    senioritySignal: {
      perceived: asString(parsed.senioritySignal?.perceived).trim(),
      target: asString(parsed.senioritySignal?.target).trim(),
      readout: asString(parsed.senioritySignal?.readout).trim(),
    },
    strengths: asArray(parsed.strengths)
      .map((item) => ({
        title: asString(item?.title).trim(),
        evidence: asString(item?.evidence).trim(),
      }))
      .filter((item) => item.title.length > 0),
    growthAreas: asArray(parsed.growthAreas)
      .map((item) => ({
        title: asString(item?.title).trim(),
        whatHappened: asString(item?.whatHappened).trim(),
        soWhat: asString(item?.soWhat).trim(),
        fix: asString(item?.fix).trim(),
        priority: asPriority(item?.priority),
        quote: asString(item?.quote).trim(),
      }))
      .filter((item) => item.title.length > 0),
    themeVerdicts: asArray(parsed.themeVerdicts)
      .map((item) => ({
        theme: asString(item?.theme).trim(),
        verdict: asString(item?.verdict).trim(),
      }))
      .filter((item) => item.theme.length > 0),
    nextSteps: asArray(parsed.nextSteps)
      .map((item) => ({
        action: asString(item?.action).trim(),
        why: asString(item?.why).trim(),
      }))
      .filter((item) => item.action.length > 0),
    closingNote: asString(parsed.closingNote).trim(),
  };
}

function asArray(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

function asPriority(value: unknown): FeedbackPriority {
  return value === 'high' || value === 'medium' || value === 'low'
    ? value
    : 'medium';
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}
