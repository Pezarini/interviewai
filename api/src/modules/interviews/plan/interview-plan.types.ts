import { Seniority } from '../catalog/catalog.types';

export type InterviewPlanStatus = 'IN_PROGRESS' | 'COMPLETED';

export type FollowUpStrategy =
  | 'probe_trade_off'
  | 'probe_real_example'
  | 'probe_failure_mode'
  | 'probe_edge_case'
  | 'probe_debugging'
  | 'probe_decision_criteria';

export interface InterviewPlanTopic {
  slug: string;
  label: string;
  guidance: string;
  maxQuestions: number;
  questionsAsked: number;
  covered: boolean;
  selectedAngle?: { id: string; text: string };
  selectedScenario?: { id: string; text: string };
  targetSeniorityLevel?: Seniority;
  followUpStrategy?: FollowUpStrategy;
}

export interface InterviewPlan {
  roleSlug: string;
  catalogVersion: string;
  status: InterviewPlanStatus;
  currentTopicIndex: number;
  topics: InterviewPlanTopic[];
}
