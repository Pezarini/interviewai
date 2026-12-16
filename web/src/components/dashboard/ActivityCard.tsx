'use client'

import { Clock, PieChart } from 'lucide-react'

import { Card } from '@/components/ui/card'
import { StatDelta } from './StatDelta'
import { AnimatedCounter } from '@/components/motion/animated-counter'
import { cn } from '@/lib/utils'
import type { KpiSet } from '@/lib/analytics/derive-metrics'
import { BRAND } from '@/lib/brand'

interface ActivityCardProps {
  kpis: KpiSet
  className?: string
}

export function ActivityCard({ kpis, className }: ActivityCardProps) {
  const avg = kpis.avgDurationMin.value
  const rate = Math.round(kpis.completionRate.value * 100)

  return (
    <Card tone="surface" className={cn('flex flex-col bg-kpi-sheen p-6', className)}>
      <h3 className="text-base font-semibold text-foreground">Entrevistas</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">Cada entrevista fortalece o entendimento da {BRAND.name}</p>

      <div className="mt-5 flex items-end gap-2">
        <span className="text-6xl font-semibold leading-none tabular-nums text-foreground">
          <AnimatedCounter value={kpis.completedCount.value} />
        </span>
        <span className="pb-1 text-sm leading-tight text-muted-foreground">
          entrevistas
          <br />
          realizadas
        </span>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border/60 bg-elevated/50 p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            Tempo médio
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl font-semibold tabular-nums text-foreground">
              {avg != null ? Math.round(avg) : '—'}
            </span>
            {avg != null && <span className="text-xs text-muted-foreground">min</span>}
          </div>
        </div>
        <div className="rounded-xl border border-border/60 bg-elevated/50 p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <PieChart className="h-3.5 w-3.5" aria-hidden />
            Constância
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-xl font-semibold tabular-nums text-foreground">{rate}</span>
            <span className="text-xs text-muted-foreground">%</span>
          </div>
        </div>
      </div>

      {kpis.completedCount.delta && (
        <div className="mt-auto flex items-center gap-2 pt-4">
          <StatDelta delta={kpis.completedCount.delta} />
          <span className="text-xs text-muted-foreground">entrevistas este mês</span>
        </div>
      )}
    </Card>
  )
}
