'use client'

import { useState } from 'react'
import { Code2, Compass, Users, type LucideIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { InterviewType } from '@/lib/service/types'
import { BRAND } from '@/lib/brand'

interface TypeOption {
  type: InterviewType
  title: string
  description: string
  icon: LucideIcon
}

const INTERVIEW_TYPE_OPTIONS: TypeOption[] = [
  {
    type: 'BEHAVIORAL',
    title: 'Comportamental',
    description:
      'Contexto, ação, resultado, ownership, comunicação e maturidade profissional.',
    icon: Users,
  },
  {
    type: 'TECHNICAL',
    title: 'Técnica',
    description:
      'Trade-offs, arquitetura, decisões técnicas, debugging e profundidade.',
    icon: Code2,
  },
  {
    type: 'CULTURAL',
    title: 'Cultural',
    description:
      'Valores, colaboração, autonomia, ambiente de trabalho e alinhamento.',
    icon: Compass,
  },
]

interface PreSessionLauncherProps {
  onStart: (type: InterviewType) => void | Promise<void>
  starting?: boolean
  error?: string | null
  defaultType?: InterviewType
}

export function PreSessionLauncher({
  onStart,
  starting = false,
  error,
  defaultType = 'TECHNICAL',
}: PreSessionLauncherProps) {
  const [selectedType, setSelectedType] = useState<InterviewType>(defaultType)

  return (
    <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
      <header className="space-y-2 text-center sm:text-left">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-soft">
          Entrevistas separadas por objetivo
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          Escolha o tipo de entrevista e entre num workspace conversacional
        </h1>
        <p className="text-sm text-muted-foreground">
          Cada entrevista respeita o tipo escolhido: comportamental, técnica ou cultural. A {BRAND.name} acompanha seu raciocínio em tempo real.
        </p>
      </header>

      <Card tone="surface" className="p-5 sm:p-6 space-y-5">
        <p className="text-sm text-muted-foreground">
          Escolha o tipo de entrevista que você quer praticar agora.
        </p>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {INTERVIEW_TYPE_OPTIONS.map((option) => {
            const active = selectedType === option.type
            const Icon = option.icon
            return (
              <button
                key={option.type}
                type="button"
                onClick={() => setSelectedType(option.type)}
                aria-pressed={active}
                className={cn(
                  'group rounded-2xl border p-4 text-left transition-colors',
                  active
                    ? 'border-primary bg-primary/10 shadow-glow-soft'
                    : 'border-border bg-elevated hover:border-border-strong',
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-surface text-muted-foreground',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <p className="text-sm font-semibold text-foreground">
                    {option.title}
                  </p>
                </div>
                <p className="mt-3 text-xs text-muted-foreground leading-snug">
                  {option.description}
                </p>
              </button>
            )
          })}
        </div>

        <div className="flex justify-center pt-2">
          <Button
            size="lg"
            onClick={() => onStart(selectedType)}
            disabled={starting}
          >
            {starting ? 'Iniciando…' : 'Iniciar entrevista'}
          </Button>
        </div>
      </Card>

      {error && (
        <Card tone="surface" className="border-danger/40 bg-danger/10 p-4">
          <p className="text-sm text-danger">{error}</p>
        </Card>
      )}
    </div>
  )
}
