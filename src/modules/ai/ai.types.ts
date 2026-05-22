export type SessionInterviewType = 'BEHAVIORAL' | 'TECHNICAL' | 'CULTURAL';

export interface InterviewPromptTurn {
  order: number;
  question: string;
  answer: string | null;
  topicSlug?: string | null;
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
  selectedAngle: { id: string; text: string } | null;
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

export type FeedbackPriority = 'high' | 'medium' | 'low';

/** An observed strength — always tied to concrete evidence from the transcript. */
export interface FeedbackStrength {
  title: string;
  evidence: string;
}

/** A coaching diagnosis: what happened, why it matters, how to fix it. */
export interface FeedbackGrowthArea {
  title: string;
  whatHappened: string;
  soWhat: string;
  fix: string;
  priority: FeedbackPriority;
}

/** Per-theme readout. `score` is deterministic; `verdict` is written by the LLM. */
export interface FeedbackThemeBreakdown {
  theme: string;
  score: number;
  verdict: string;
}

export interface FeedbackNextStep {
  action: string;
  why: string;
}

export interface FeedbackSenioritySignal {
  perceived: string;
  target: string;
  readout: string;
}

export interface FeedbackDimensions {
  communication: number;
  technicalDepth: number;
}

/**
 * The qualitative half of the feedback — everything the LLM is allowed to
 * write. Every numeric score (overall, dimensions, per-theme) is computed
 * deterministically by the backend and never comes from the LLM.
 */
export interface FeedbackQualitative {
  headline: string;
  senioritySignal: FeedbackSenioritySignal;
  strengths: FeedbackStrength[];
  growthAreas: FeedbackGrowthArea[];
  themeVerdicts: Array<{ theme: string; verdict: string }>;
  nextSteps: FeedbackNextStep[];
  closingNote: string;
}

/**
 * The full structured post-interview feedback report. Persisted on
 * `interview_feedbacks.report` and sent to the client as `session.feedback`.
 */
export interface InterviewFeedbackReport {
  overallScore: number;
  scoreBand: string;
  headline: string;
  senioritySignal: FeedbackSenioritySignal;
  dimensions: FeedbackDimensions;
  strengths: FeedbackStrength[];
  growthAreas: FeedbackGrowthArea[];
  themeBreakdown: FeedbackThemeBreakdown[];
  nextSteps: FeedbackNextStep[];
  closingNote: string;
}

/** @deprecated Kept as an alias during the migration — use InterviewFeedbackReport. */
export type GeneratedFeedback = InterviewFeedbackReport;
