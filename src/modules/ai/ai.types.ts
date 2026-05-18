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
  shouldFinish: boolean;
  evaluation: GeneratedTurnEvaluation;
  source: 'llm' | 'fallback';
}

export interface GeneratedFeedback {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  detailedAnalysis: string;
}
