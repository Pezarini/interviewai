'use client'

import { Card } from '@/components/ui/card'
import { ScoreRing } from '@/components/atoms/score-ring'
import { StatDelta } from './StatDelta'
import { scoreBandLabel } from '@/components/feedback/scoreColors'
import { cn } from '@/lib/utils'
import type { KpiSet } from '@/lib/analytics/derive-metrics'
import { BRAND } from '@/lib/brand'

interface PerformanceHeroCardProps {
  kpis: KpiSet
  className?: string
}

export function PerformanceHeroCard({ kpis, className }: PerformanceHeroCardProps) {
  const score = kpis.overallScore.value

  return (
    <Card tone="surface" className={cn('flex flex-col bg-kpi-sheen p-6', className)}>
      <h3 className="text-base font-semibold text-foreground">Leitura atual</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">O que a {BRAND.name} entende até aqui</p>

      <div className="flex flex-1 items-center justify-center py-5">
        {score != null ? (
          <ScoreRing value={score} size="lg" label={scoreBandLabel(score)} />
        ) : (
          <div className="flex h-40 w-40 flex-col items-center justify-center rounded-full border border-dashed border-border text-center">
            <span className="text-3xl font-semibold text-muted-foreground">—</span>
            <span className="mt-1 text-xs text-muted-foreground">Sem evidências ainda</span>
          </div>
        )}
      </div>

      {kpis.overallScore.delta && (
        <div className="flex items-center gap-2">
          <StatDelta delta={kpis.overallScore.delta} suffix=" pts" />
          <span className="text-xs text-muted-foreground">desde a última entrevista</span>
        </div>
      )}
    </Card>
  )
}
