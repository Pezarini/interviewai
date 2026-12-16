import type {
  OnboardingAiIntensity,
  OnboardingDuration,
  OnboardingGoal,
  OnboardingInterviewType,
  OnboardingPreferences,
  OnboardingRole,
  OnboardingSeniority,
  Role,
  Seniority,
  InterviewType,
  InterviewObjective,
} from '@/types/onboarding'

export interface OnboardingFlowState {
  step: 1 | 2 | 3 | 4
  goal?: OnboardingGoal
  role?: OnboardingRole
  seniority?: OnboardingSeniority
  stack: string[]
  interviewType?: OnboardingInterviewType
  aiIntensity?: OnboardingAiIntensity
  duration?: OnboardingDuration
  saving: boolean
  error: string | null
}

export interface OnboardingApiPayload {
  professional_area?: string
  current_position?: string
  role?: Role
  seniority: Seniority
  interview_type: InterviewType
  interview_language?: string
  objective: InterviewObjective
  preferences?: Record<string, unknown>
}

// TODO: extend ROLE_SLUGS in interviewApi/src/modules/interviews/catalog/catalog.types.ts:16
// to add 'fullstack' and 'data-ai' as first-class catalog entries.
// Until then, both fall back to 'backend-node' for the legacy `role` column;
// the rich value is preserved in preferences.role.
const roleToLegacy: Record<OnboardingRole, Role> = {
  backend: 'backend-node',
  frontend: 'frontend-react',
  fullstack: 'backend-node',
  mobile: 'mobile',
  devops: 'devops',
  'data-ai': 'backend-node',
}

const seniorityToLegacy: Record<OnboardingSeniority, Seniority> = {
  junior: 'junior',
  mid: 'pleno',
  senior: 'senior',
  staff: 'lideranca',
}

const interviewTypeToLegacy: Record<OnboardingInterviewType, InterviewType> = {
  conversational: 'tecnica',
  'real-scenarios': 'tecnica',
  'system-design': 'tecnica',
  behavioral: 'comportamental',
  mixed: 'ambas',
}

const goalToObjective: Record<OnboardingGoal, InterviewObjective> = {
  job: 'vaga_real',
  practice: 'treino',
  growth: 'evolucao',
  other: 'treino',
}

export function toApiPayload(state: OnboardingFlowState): OnboardingApiPayload {
  if (!state.seniority || !state.interviewType || !state.goal) {
    throw new Error('Onboarding state is incomplete: missing required fields.')
  }

  const preferences: Record<string, unknown> = {
    goal: state.goal,
    role: state.role,
    seniority: state.seniority,
    stack: state.stack,
    interviewType: state.interviewType,
    aiIntensity: state.aiIntensity,
    duration: state.duration,
  }

  return {
    role: state.role ? roleToLegacy[state.role] : undefined,
    seniority: seniorityToLegacy[state.seniority],
    interview_type: interviewTypeToLegacy[state.interviewType],
    objective: goalToObjective[state.goal],
    preferences,
  }
}
