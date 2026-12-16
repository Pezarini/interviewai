'use client'

import {
  BarChart3,
  Infinity as InfinityIcon,
  Layers3,
  MonitorSmartphone,
  Server,
  Smartphone,
} from 'lucide-react'

import type { OnboardingRole, OnboardingSeniority } from '@/types/onboarding'
import { OptionCard } from './OptionCard'
import { StackTagInput } from './StackTagInput'
import { BRAND } from '@/lib/brand'

type StepProfileProps = {
  role?: OnboardingRole
  seniority?: OnboardingSeniority
  stack: string[]
  onRoleChange: (role: OnboardingRole) => void
  onSeniorityChange: (seniority: OnboardingSeniority) => void
  onStackChange: (stack: string[]) => void
}

const ROLES: { value: OnboardingRole; title: string; icon: React.ReactNode }[] = [
  { value: 'backend', title: 'Backend', icon: <Server className="h-5 w-5" /> },
  { value: 'frontend', title: 'Frontend', icon: <MonitorSmartphone className="h-5 w-5" /> },
  { value: 'fullstack', title: 'Full Stack', icon: <Layers3 className="h-5 w-5" /> },
  { value: 'mobile', title: 'Mobile', icon: <Smartphone className="h-5 w-5" /> },
  { value: 'devops', title: 'DevOps', icon: <InfinityIcon className="h-5 w-5" /> },
  { value: 'data-ai', title: 'Data / AI', icon: <BarChart3 className="h-5 w-5" /> },
]

const SENIORITIES: { value: OnboardingSeniority; title: string }[] = [
  { value: 'junior', title: 'Júnior' },
  { value: 'mid', title: 'Pleno' },
  { value: 'senior', title: 'Sênior' },
  { value: 'staff', title: 'Staff+' },
]

export function StepProfile({
  role,
  seniority,
  stack,
  onRoleChange,
  onSeniorityChange,
  onStackChange,
}: StepProfileProps) {
  return (
    <div className="space-y-6">
      <header className="space-y-2 text-center">
        <h2 id="onboarding-title" className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Qual é o seu perfil técnico?
        </h2>
        <p className="mx-auto max-w-xl text-sm text-muted-foreground">
          Isso ajuda a {BRAND.name} a tornar as entrevistas mais relevantes para o seu nível e stack.
        </p>
      </header>

      <section className="space-y-3">
        <p className="text-sm font-medium text-muted-foreground">Qual é a sua função principal?</p>
        <div role="radiogroup" aria-label="Função principal" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ROLES.map((option) => (
            <OptionCard
              key={option.value}
              selected={role === option.value}
              onSelect={() => onRoleChange(option.value)}
              icon={option.icon}
              title={option.title}
              layout="stacked"
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <p className="text-sm font-medium text-muted-foreground">Qual é a sua senioridade?</p>
        <div role="radiogroup" aria-label="Senioridade" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SENIORITIES.map((option) => (
            <OptionCard
              key={option.value}
              selected={seniority === option.value}
              onSelect={() => onSeniorityChange(option.value)}
              title={option.title}
              layout="compact"
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium text-muted-foreground">Qual sua stack principal?</p>
          <span className="text-xs text-subtle-foreground">opcional</span>
        </div>
        <StackTagInput value={stack} onChange={onStackChange} />
      </section>
    </div>
  )
}
