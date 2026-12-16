'use client'

import {
  Boxes,
  Briefcase,
  Clock,
  MessageCircle,
  Scale,
  Shuffle,
  Smile,
  Users,
  Zap,
} from 'lucide-react'

import type {
  OnboardingAiIntensity,
  OnboardingDuration,
  OnboardingInterviewType,
} from '@/types/onboarding'
import { cn } from '@/lib/utils'
import { OptionCard } from './OptionCard'
import { BRAND } from '@/lib/brand'

type StepPracticeProps = {
  interviewType?: OnboardingInterviewType
  aiIntensity?: OnboardingAiIntensity
  duration?: OnboardingDuration
  onInterviewTypeChange: (value: OnboardingInterviewType) => void
  onAiIntensityChange: (value: OnboardingAiIntensity) => void
  onDurationChange: (value: OnboardingDuration) => void
}

const INTERVIEW_TYPES: {
  value: OnboardingInterviewType
  title: string
  icon: React.ReactNode
}[] = [
  { value: 'conversational', title: 'Conversacional', icon: <MessageCircle className="h-5 w-5" /> },
  { value: 'real-scenarios', title: 'Cenários reais', icon: <Briefcase className="h-5 w-5" /> },
  { value: 'system-design', title: 'System Design', icon: <Boxes className="h-5 w-5" /> },
  { value: 'behavioral', title: 'Comportamental', icon: <Users className="h-5 w-5" /> },
  { value: 'mixed', title: 'Misto', icon: <Shuffle className="h-5 w-5" /> },
]

const INTENSITIES: {
  value: OnboardingAiIntensity
  title: string
  description: string
  icon: React.ReactNode
  badge?: string
}[] = [
  {
    value: 'friendly',
    title: 'Mais amigável',
    description: 'Leituras leves e orientadoras.',
    icon: <Smile className="h-5 w-5" />,
  },
  {
    value: 'balanced',
    title: 'Balanceado',
    description: 'Equilíbrio ideal entre desafio e aprendizado.',
    icon: <Scale className="h-5 w-5" />,
    badge: 'Recomendado',
  },
  {
    value: 'strict',
    title: 'Mais rigoroso',
    description: 'Sessões mais exigentes e técnicas.',
    icon: <Zap className="h-5 w-5" />,
  },
]

const DURATIONS: OnboardingDuration[] = [15, 30, 45]

export function StepPractice({
  interviewType,
  aiIntensity,
  duration,
  onInterviewTypeChange,
  onAiIntensityChange,
  onDurationChange,
}: StepPracticeProps) {
  const selectedIntensity = INTENSITIES.find((i) => i.value === aiIntensity)

  return (
    <div className="space-y-4">
      <header className="space-y-2 text-center">
        <h2 id="onboarding-title" className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Como você quer praticar?
        </h2>
        <p className="mx-auto max-w-xl text-sm text-muted-foreground">
          Ajuste o tom da {BRAND.name} para deixar a entrevista mais alinhada ao seu momento.
        </p>
      </header>

      {/* <section className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">Tipo de entrevista</p>
        <div role="radiogroup" aria-label="Tipo de entrevista" className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5">
          {INTERVIEW_TYPES.map((option) => (
            <OptionCard
              key={option.value}
              selected={interviewType === option.value}
              onSelect={() => onInterviewTypeChange(option.value)}
              icon={option.icon}
              title={option.title}
              layout="compact"
            />
          ))}
        </div>
      </section> */}

      <section className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">Tom da {BRAND.name}</p>
        <div role="radiogroup" aria-label={`Tom da ${BRAND.name}`} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {INTENSITIES.map((option) => (
            <OptionCard
              key={option.value}
              selected={aiIntensity === option.value}
              onSelect={() => onAiIntensityChange(option.value)}
              icon={option.icon}
              title={option.title}
              layout="compact"
              badge={option.value !== aiIntensity ? option.badge : undefined}
            />
          ))}
        </div>
        {selectedIntensity && (
          <p className="text-center text-xs text-muted-foreground">
            {selectedIntensity.description}
          </p>
        )}
      </section>

      <section className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">Duração desejada</p>
        <div role="radiogroup" aria-label="Duração desejada" className="grid grid-cols-3 gap-2">
          {DURATIONS.map((minutes) => {
            const selected = duration === minutes
            return (
              <button
                key={minutes}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onDurationChange(minutes)}
                className={cn(
                  'inline-flex h-10 items-center justify-center gap-2 rounded-xl border bg-surface text-sm font-semibold transition-all',
                  'hover:border-border-strong hover:-translate-y-0.5',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-elevated',
                  selected ? 'border-primary text-foreground shadow-glow-primary' : 'border-border text-muted-foreground',
                )}
              >
                <Clock className="h-4 w-4" />
                {minutes} min
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
