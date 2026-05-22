export type InterviewPlanStatus = 'IN_PROGRESS' | 'COMPLETED';

export interface InterviewPlanTopic {
  slug: string;
  label: string;
  guidance: string;
  maxQuestions: number;
  questionsAsked: number;
  covered: boolean;
  selectedAngle?: { id: string; text: string };
}

/**
 * The full backend-owned interview plan. Persisted as JSONB on
 * `interview_sessions.plan`. The LLM never sees this object directly — only the
 * derived `InterviewDirective` for the current turn.
 */
export interface InterviewPlan {
  roleSlug: string;
  catalogVersion: string;
  status: InterviewPlanStatus;
  currentTopicIndex: number;
  topics: InterviewPlanTopic[];
}
