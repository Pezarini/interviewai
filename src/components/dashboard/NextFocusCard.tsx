'use client'

import Link from 'next/link'
import { ArrowRight, Sparkles } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { FocusArea } from '@/lib/analytics/derive-metrics'
import { BRAND } from '@/lib/brand'

interface NextFocusCardProps {
  recommendation: string | null
  focusArea: FocusArea | null
  hasActiveSession?: boolean
  className?: string
}

export function NextFocusCard({
  recommendation,
  focusArea,
  hasActiveSession = false,
  className,
}: NextFocusCardProps) {
  const headline = focusArea?.theme ?? 'O que observar a seguir'
  const body =
    recommendation ??
    `Conclua a primeira entrevista para a ${BRAND.name} sugerir onde olhar em seguida.`
  const steps = focusArea?.nextSteps?.slice(0, 3) ?? []

  return (
    <div
      className={cn(
        'relative flex flex-col overflow-hidden rounded-2xl border border-primary/40 bg-elevated p-6 shadow-glow-primary',
        className,
      )}
    >
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/20 blur-3xl"
        aria-hidden
      />

      <div className="relative flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary-soft" aria-hidden />
        <span className="text-sm font-semibold text-foreground">Próxima observação</span>
        <Badge variant="primary" className="ml-auto">
          Sugerido
        </Badge>
      </div>

      <h2 className="relative mt-5 text-2xl font-semibold leading-tight text-foreground">
        {headline}
      </h2>

      <p className="relative mt-3 text-sm leading-relaxed text-muted-foreground">{body}</p>

      {steps.length > 0 && (
        <ul className="relative mt-4 space-y-1.5">
          {steps.map((step, i) => (
            <li
              key={i}
              className="flex items-start gap-2 text-xs leading-snug text-foreground/90"
            >
              <span
                className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full bg-primary-soft"
                aria-hidden
              />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      )}

      <Button className="relative mt-6 w-full" asChild>
        <Link href="/interview">
          {hasActiveSession ? 'Retomar entrevista' : 'Iniciar entrevista'}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </Button>
    </div>
  )
}
