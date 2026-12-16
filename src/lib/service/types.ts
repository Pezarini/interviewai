export type InterviewType = 'BEHAVIORAL' | 'TECHNICAL' | 'CULTURAL'

export interface ResumeProfile {
  id: string
  userId: string
  fileName: string
  summary: string
  structuredData: Record<string, any>
  parsingStatus: string
  createdAt: string
  updatedAt: string
}

export interface InterviewProgress {
  answeredTurns: number
  totalTurns: number
  remainingTurns: number
}

export interface InterviewTurn {
  id: string
  order: number
  question: string
  answer?: string | null
  transcript?: string | null
  evaluationSummary?: string | null
  improvementTip?: string | null
  mainGap?: string | null
  suggestedNextIntent?: string | null
  decisionRationale?: string | null
  scoreClarity?: number | null
  scoreDepth?: number | null
  scoreRelevance?: number | null
  scoreStructure?: number | null
  createdAt: string
  answeredAt?: string | null
}

export type FeedbackPriority = 'high' | 'medium' | 'low'

export interface FeedbackStrength {
  title: string
  evidence: string
}

export interface FeedbackGrowthArea {
  title: string
  whatHappened: string
  soWhat: string
  fix: string
  priority: FeedbackPriority
}

export interface FeedbackThemeBreakdown {
  theme: string
  score: number
  verdict: string
}

export interface FeedbackNextStep {
  action: string
  why: string
}

export interface FeedbackSenioritySignal {
  perceived: string
  target: string
  readout: string
}

export interface FeedbackDimensions {
  communication: number
  technicalDepth: number
}

export type FeedbackScoreStatus = 'AVAILABLE' | 'INSUFFICIENT_EVIDENCE'

export interface FeedbackScoreEvidence {
  answeredTurns: number
  usefulAnswers: number
  scoredTurns: number
  expectedTurns: number
  completionRatio: number
}

export interface InterviewFeedback {
  overallScore: number | null
  scoreStatus?: FeedbackScoreStatus
  scoreReason?: string
  scoreEvidence?: FeedbackScoreEvidence
  scoreBand: string
  headline: string
  senioritySignal: FeedbackSenioritySignal
  dimensions: FeedbackDimensions
  strengths: FeedbackStrength[]
  growthAreas: FeedbackGrowthArea[]
  themeBreakdown: FeedbackThemeBreakdown[]
  nextSteps: FeedbackNextStep[]
  closingNote: string
}

export interface InterviewSession {
  id: string
  status: 'IN_PROGRESS' | 'COMPLETED'
  mode: 'TEXT'
  interviewType: InterviewType
  createdAt: string
  startedAt: string
  completedAt?: string | null
  lastActivityAt?: string
  currentQuestion?: string | null
  currentTurnOrder?: number | null
  progress: InterviewProgress
  turns: InterviewTurn[]
  feedback?: InterviewFeedback | null
  roleLabel?: string | null
  seniorityLabel?: string | null
  scenarioBrief?: {
    description: string
    requirements?: string[]
  } | null
  sectionPlan?: Array<{ slug: string; label: string }> | null
}

export interface InterviewCreateResult {
  session: InterviewSession
  resumed: boolean
  currentQuestion?: string | null
  currentTurnOrder?: number | null
  progress: InterviewProgress
}

export interface InterviewTurnResult {
  session: InterviewSession
  currentQuestion?: string | null
  currentTurnOrder?: number | null
  progress: InterviewProgress
  lastTurnEvaluation?: InterviewTurn | null
  feedback?: InterviewFeedback | null
  isComplete: boolean
}
