'use client'

import { Code2, Sparkles, Target, TrendingUp } from 'lucide-react'

import type { OnboardingGoal } from '@/types/onboarding'
import { OptionCard } from './OptionCard'
import { BRAND } from '@/lib/brand'

type StepObjectiveProps = {
  value?: OnboardingGoal
  onSelect: (goal: OnboardingGoal) => void
}

const OPTIONS: {
  value: OnboardingGoal
  title: string
  description: string
  icon: React.ReactNode
}[] = [
  {
    value: 'job',
    title: 'Conseguir um emprego',
    description: 'Estou me preparando para processos seletivos.',
    icon: <Target className="h-5 w-5" />,
  },
  {
    value: 'practice',
    title: 'Evoluir com constância',
    description: 'Quero praticar e ver meu entendimento crescer.',
    icon: <TrendingUp className="h-5 w-5" />,
  },
  {
    value: 'growth',
    title: 'Evoluir como engenheiro',
    description: 'Quero aprimorar minhas habilidades técnicas.',
    icon: <Code2 className="h-5 w-5" />,
  },
  {
    value: 'other',
    title: 'Outros objetivos',
    description: 'Tenho um objetivo diferente no momento.',
    icon: <Sparkles className="h-5 w-5" />,
  },
]

export function StepObjective({ value, onSelect }: StepObjectiveProps) {
  return (
    <div className="space-y-6">
      <header className="space-y-2 text-center">
        <h2
          id="onboarding-title"
          className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
        >
          Qual é o seu objetivo agora?
        </h2>
        <p className="mx-auto max-w-xl text-sm text-muted-foreground">
          Isso ajuda a {BRAND.name} a começar a leitura a partir do seu momento.
        </p>
      </header>

      <div role="radiogroup" aria-labelledby="onboarding-title" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {OPTIONS.map((option) => (
          <OptionCard
            key={option.value}
            selected={value === option.value}
            onSelect={() => onSelect(option.value)}
            icon={option.icon}
            title={option.title}
            description={option.description}
          />
        ))}
      </div>
    </div>
  )
}
