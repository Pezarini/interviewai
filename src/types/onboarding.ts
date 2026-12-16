export type ProfessionalArea =
  | 'tecnologia'
  | 'saude'
  | 'educacao'
  | 'financas'
  | 'marketing'
  | 'vendas'
  | 'rh'
  | 'juridico'
  | 'engenharia'
  | 'design'
  | 'outro'

export type Seniority = 'junior' | 'pleno' | 'senior' | 'especialista' | 'lideranca'

export type Role =
  | 'backend-node'
  | 'backend-java'
  | 'frontend-react'
  | 'mobile'
  | 'devops'

export type InterviewType = 'tecnica' | 'comportamental' | 'ambas'

export type InterviewLanguage = 'pt' | 'en' | 'es'

export type InterviewObjective = 'vaga_real' | 'treino' | 'evolucao'

export interface OnboardingData {
  professional_area: ProfessionalArea
  current_position: string
  role: Role
  seniority: Seniority
  interview_type: InterviewType
  interview_language: InterviewLanguage
  objective: InterviewObjective
}

// Rich onboarding vocabulary used by the new 4-step modal flow.
// Mapped down to legacy DB fields via lib/onboarding/mapping.ts.

export type OnboardingGoal = 'job' | 'practice' | 'growth' | 'other'

export type OnboardingRole =
  | 'backend'
  | 'frontend'
  | 'fullstack'
  | 'mobile'
  | 'devops'
  | 'data-ai'

export type OnboardingSeniority = 'junior' | 'mid' | 'senior' | 'staff'

export type OnboardingInterviewType =
  | 'conversational'
  | 'real-scenarios'
  | 'system-design'
  | 'behavioral'
  | 'mixed'

export type OnboardingAiIntensity = 'friendly' | 'balanced' | 'strict'

export type OnboardingDuration = 15 | 30 | 45

export interface OnboardingPreferences {
  goal?: OnboardingGoal
  role?: OnboardingRole
  seniority?: OnboardingSeniority
  stack?: string[]
  interviewType?: OnboardingInterviewType
  aiIntensity?: OnboardingAiIntensity
  duration?: OnboardingDuration
}
