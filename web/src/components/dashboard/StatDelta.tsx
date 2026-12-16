import { ArrowDown, ArrowUp, Minus } from 'lucide-react'

import { cn } from '@/lib/utils'
import type { StatDelta as StatDeltaData } from '@/lib/analytics/derive-metrics'

interface StatDeltaProps {
  delta: StatDeltaData | null
  suffix?: string
  formatter?: (value: number) => string
  className?: string
}

const toneClasses = {
  up: 'bg-success-soft/40 text-success border border-success/30',
  down: 'bg-danger-soft/40 text-danger border border-danger/30',
  neutral: 'bg-elevated text-muted-foreground border border-border',
} as const

export function StatDelta({ delta, suffix, formatter, className }: StatDeltaProps) {
  if (!delta) return null
  const Icon = delta.tone === 'up' ? ArrowUp : delta.tone === 'down' ? ArrowDown : Minus
  const abs = Math.abs(delta.value)
  const formatted = formatter ? formatter(abs) : abs.toFixed(0)

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums',
        toneClasses[delta.tone],
        className
      )}
      aria-label={`Variação ${delta.tone === 'up' ? 'positiva' : delta.tone === 'down' ? 'negativa' : 'neutra'} de ${formatted}${suffix ?? ''}`}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {formatted}
      {suffix}
    </span>
  )
}
