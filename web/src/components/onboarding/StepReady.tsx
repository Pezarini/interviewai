'use client'

import * as React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Check, Lock, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { durations as motionDurations, easeOutExpo } from '@/lib/motion'
import type {
  OnboardingAiIntensity,
  OnboardingDuration,
  OnboardingGoal,
  OnboardingInterviewType,
  OnboardingRole,
  OnboardingSeniority,
} from '@/types/onboarding'

import { LogoOrb } from './LogoOrb'
import { BRAND } from '@/lib/brand'

type StepReadyProps = {
  role?: OnboardingRole
  seniority?: OnboardingSeniority
  goal?: OnboardingGoal
  interviewType?: OnboardingInterviewType
  aiIntensity?: OnboardingAiIntensity
  duration?: OnboardingDuration
  stack: string[]
  saving: boolean
  error: string | null
  onStart: () => void
}

const ROLE_LABEL: Record<OnboardingRole, string> = {
  backend: 'Backend',
  frontend: 'Frontend',
  fullstack: 'Full Stack',
  mobile: 'Mobile',
  devops: 'DevOps',
  'data-ai': 'Data / AI',
}

const SENIORITY_LABEL: Record<OnboardingSeniority, string> = {
  junior: 'Júnior',
  mid: 'Pleno',
  senior: 'Sênior',
  staff: 'Staff+',
}

const GOAL_LABEL: Record<OnboardingGoal, string> = {
  job: 'Vaga real',
  practice: 'Treinamento',
  growth: 'Evolução',
  other: 'Outros',
}

const INTERVIEW_TYPE_LABEL: Record<OnboardingInterviewType, string> = {
  conversational: 'Conversacional',
  'real-scenarios': 'Cenários reais',
  'system-design': 'System Design',
  behavioral: 'Comportamental',
  mixed: 'Misto',
}

const INTENSITY_LABEL: Record<OnboardingAiIntensity, string> = {
  friendly: 'Amigável',
  balanced: 'Balanceado',
  strict: 'Rigoroso',
}

const PREPARATION_STEPS = [
  'Lendo seu perfil',
  'Selecionando as primeiras evidências',
  `Calibrando a ${BRAND.name}`,
]

type SummaryItem = { label: string; value: string }

export function StepReady({
  role,
  seniority,
  goal,
  interviewType,
  aiIntensity,
  duration,
  stack,
  saving,
  error,
  onStart,
}: StepReadyProps) {
  const reduce = useReducedMotion()
  const [completedSteps, setCompletedSteps] = React.useState<number>(reduce ? PREPARATION_STEPS.length : 0)

  React.useEffect(() => {
    if (reduce) {
      setCompletedSteps(PREPARATION_STEPS.length)
      return
    }
    const timers = PREPARATION_STEPS.map((_, index) =>
      window.setTimeout(() => setCompletedSteps((current) => Math.max(current, index + 1)), 700 * (index + 1)),
    )
    return () => {
      timers.forEach((id) => window.clearTimeout(id))
    }
  }, [reduce])

  const allReady = completedSteps >= PREPARATION_STEPS.length

  const summary: SummaryItem[] = []
  if (role) summary.push({ label: 'Perfil', value: ROLE_LABEL[role] })
  if (seniority) summary.push({ label: 'Nível', value: SENIORITY_LABEL[seniority] })
  if (interviewType) summary.push({ label: 'Entrevista', value: INTERVIEW_TYPE_LABEL[interviewType] })
  if (goal) summary.push({ label: 'Objetivo', value: GOAL_LABEL[goal] })
  if (aiIntensity) summary.push({ label: 'Intensidade', value: INTENSITY_LABEL[aiIntensity] })
  if (duration) summary.push({ label: 'Duração', value: `${duration} min` })

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <LogoOrb size={48} />
        <div className="space-y-1.5">
          <h2 id="onboarding-title" className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Sua primeira entrevista está pronta.
          </h2>
          <p className="mx-auto max-w-sm text-sm text-muted-foreground">
            A {BRAND.name} vai começar a leitura a partir do seu perfil.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-border/60 bg-surface/40 px-4 py-3 md:grid-cols-3">
        {summary.map((item) => (
          <div key={item.label} className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-subtle-foreground">{item.label}</p>
            <p className="mt-0.5 truncate text-sm font-medium text-foreground">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-surface/60 p-4">
        <div className="flex items-center gap-3">
          {allReady ? (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-primary-soft">
              <Check className="h-4 w-4" />
            </div>
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-primary-soft">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          )}
          <p className="text-sm font-medium text-foreground">
            {allReady ? 'Tudo pronto para começar.' : 'Preparando sua primeira entrevista...'}
          </p>
        </div>
        <ul className="mt-3 space-y-1.5">
          {PREPARATION_STEPS.map((label, index) => {
            const done = index < completedSteps
            return (
              <motion.li
                key={label}
                initial={reduce ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: done ? 1 : 0.35, x: 0 }}
                transition={{ duration: motionDurations.short, ease: easeOutExpo }}
                className="flex items-center gap-2.5 text-sm"
              >
                <span
                  className={cn(
                    'flex h-4 w-4 items-center justify-center rounded-full',
                    done ? 'bg-success/20 text-success' : 'bg-border/40 text-subtle-foreground',
                  )}
                >
                  <Check className="h-2.5 w-2.5" />
                </span>
                <span className={cn(done ? 'text-foreground' : 'text-muted-foreground')}>{label}</span>
              </motion.li>
            )
          })}
        </ul>
      </div>

      {error && (
        <div className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-foreground">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <Button
          variant="default"
          size="lg"
          onClick={onStart}
          disabled={!allReady || saving}
          className="w-full bg-brand-gradient"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Salvando...
            </>
          ) : (
            <>
              Iniciar minha primeira entrevista
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-xs text-subtle-foreground">
          <Lock className="h-3 w-3" />
          Seus dados estão protegidos e nunca serão compartilhados.
        </p>
      </div>
    </div>
  )
}
