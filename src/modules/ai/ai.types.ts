export type SessionInterviewType = 'BEHAVIORAL' | 'TECHNICAL' | 'CULTURAL';

export interface InterviewPromptTurn {
  order: number;
  question: string;
  answer: string | null;
  suggestedNextIntent?: string | null;
  mainGap?: string | null;
  clarityScore?: number | null;
  depthScore?: number | null;
  relevanceScore?: number | null;
  structureScore?: number | null;
}

export interface ResumeContext {
  summary: string;
  structuredData: Record<string, any>;
}

export interface GeneratedResumeProfile {
  summary: string;
  structuredData: Record<string, any>;
}

export interface GeneratedTurnEvaluation {
  clarityScore: number;
  depthScore: number;
  relevanceScore: number;
  structureScore: number;
  summary: string;
  improvementTip: string;
  mainGap: string;
  suggestedNextIntent: string;
  decisionRationale: string;
}

export interface GeneratedInterviewTurn {
  interviewerMessage: string;
  evaluation: GeneratedTurnEvaluation;
  source: 'llm' | 'fallback';
}

/**
 * The per-turn instruction the backend hands to the LLM. The LLM must obey it:
 * it controls which topic, which question number, and whether the interview is
 * closing. The LLM never decides topic switches or when to finish.
 */
export interface InterviewDirective {
  topicSlug: string;
  topicLabel: string;
  topicGuidance: string;
  questionNumber: number;
  maxQuestions: number;
  /** True for the very first question of the whole session. */
  isOpeningInterview: boolean;
  /** True for the first question of the current topic. */
  isOpeningTopic: boolean;
  /** True when no further question may be asked on this topic after this turn. */
  isLastQuestionOfTopic: boolean;
  /** True when the interview ends after evaluating the previous answer. */
  isClosing: boolean;
  nextTopicLabel: string | null;
  previousQuestion: string | null;
  previousAnswer: string | null;
  coveredSummaries: Array<{ topicLabel: string; summary: string }>;
}

export interface GeneratedFeedback {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  detailedAnalysis: string;
}
