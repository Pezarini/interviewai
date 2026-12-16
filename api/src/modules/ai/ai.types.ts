import { Seniority } from '../interviews/catalog/catalog.types';
import { FollowUpStrategy } from '../interviews/plan/interview-plan.types';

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

export interface InterviewerRegister {
  tone: string;
  expectation: string;
}

export interface InterviewDirective {
  topicSlug: string;
  topicLabel: string;
  topicGuidance: string;
  selectedAngle: { id: string; text: string } | null;
  selectedScenario: { id: string; text: string } | null;
  targetSeniorityLevel: Seniority | null;
  followUpStrategy: FollowUpStrategy | null;
  interviewerRegister: InterviewerRegister;
  questionNumber: number;
  maxQuestions: number;
  isOpeningInterview: boolean;
  isOpeningTopic: boolean;
  isLastQuestionOfTopic: boolean;
  isClosing: boolean;
  nextTopicLabel: string | null;
  previousQuestion: string | null;
  previousAnswer: string | null;
  coveredSummaries: Array<{ topicLabel: string; summary: string }>;
}

export type FeedbackPriority = 'high' | 'medium' | 'low';

export interface FeedbackStrength {
  title: string;
  evidence: string;
}

export interface FeedbackGrowthArea {
  title: string;
  whatHappened: string;
  soWhat: string;
  fix: string;
  priority: FeedbackPriority;
  quote?: string;
}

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

export type FeedbackScoreStatus = 'AVAILABLE' | 'INSUFFICIENT_EVIDENCE';

export interface FeedbackScoreEvidence {
  answeredTurns: number;
  usefulAnswers: number;
  scoredTurns: number;
  expectedTurns: number;
  completionRatio: number;
}

export interface FeedbackQualitative {
  headline: string;
  senioritySignal: FeedbackSenioritySignal;
  strengths: FeedbackStrength[];
  growthAreas: FeedbackGrowthArea[];
  themeVerdicts: Array<{ theme: string; verdict: string }>;
  nextSteps: FeedbackNextStep[];
  closingNote: string;
}

export interface InterviewFeedbackReport {
  overallScore: number | null;
  scoreStatus: FeedbackScoreStatus;
  scoreReason?: string;
  scoreEvidence: FeedbackScoreEvidence;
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

export type GeneratedFeedback = InterviewFeedbackReport;
