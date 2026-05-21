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

export interface StructuredInterviewFeedbackResponse {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  detailedAnalysis: string;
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

export function parseStructuredInterviewFeedbackResponse(
  content: string | null,
): StructuredInterviewFeedbackResponse | null {
  if (!content) {
    return null;
  }

  try {
    const parsed = JSON.parse(content) as StructuredInterviewFeedbackResponse;
    if (
      typeof parsed?.overallScore !== 'number' ||
      !Array.isArray(parsed?.strengths) ||
      !Array.isArray(parsed?.weaknesses) ||
      !Array.isArray(parsed?.recommendations) ||
      typeof parsed?.detailedAnalysis !== 'string'
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}
