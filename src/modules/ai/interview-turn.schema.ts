import { isValidInterviewIntent } from './interview-intents';

export interface StructuredInterviewTurnResponse {
  interviewer_message?: string;
  internal_assessment?: {
    answer_quality?: 'not_applicable' | 'weak' | 'medium' | 'strong' | string;
    main_gap?: string;
    next_intent?: string;
    decision_rationale?: string;
  };
  turn_evaluation?: {
    clarity_score?: number;
    depth_score?: number;
    relevance_score?: number;
    structure_score?: number;
    summary?: string;
    improvement_tip?: string;
  };
  should_finish?: boolean;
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
      should_finish: typeof parsed.should_finish === 'boolean' ? parsed.should_finish : false,
      internal_assessment: {
        answer_quality: normalizeAnswerQuality(parsed.internal_assessment?.answer_quality),
        main_gap: asString(parsed.internal_assessment?.main_gap),
        next_intent: normalizeIntent(parsed.internal_assessment?.next_intent),
        decision_rationale: asString(parsed.internal_assessment?.decision_rationale),
      },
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

function normalizeAnswerQuality(
  value: unknown,
): 'not_applicable' | 'weak' | 'medium' | 'strong' {
  if (value === 'weak' || value === 'medium' || value === 'strong') {
    return value;
  }

  return 'not_applicable';
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function normalizeIntent(value: unknown): string {
  return isValidInterviewIntent(value) ? value : '';
}

