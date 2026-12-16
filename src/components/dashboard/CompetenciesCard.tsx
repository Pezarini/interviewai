'use client'

import { Award } from 'lucide-react'

import { Card } from '@/components/ui/card'
import { TopicChip } from '@/components/atoms/topic-chip'
import { scoreHex } from '@/components/feedback/scoreColors'
import { cn } from '@/lib/utils'
import type { ThemeScore } from '@/lib/analytics/derive-readiness'
import { BRAND } from '@/lib/brand'

interface CompetenciesCardProps {
  strengths: ThemeScore[]
  weaknesses: ThemeScore[]
  className?: string
}

export function CompetenciesCard({
  strengths,
  weaknesses,
  className,
}: CompetenciesCardProps) {
  const hasData = strengths.length > 0 || weaknesses.length > 0

  if (!hasData) {
    return (
      <Card tone="surface" className={cn('p-5 space-y-3', className)}>
        <CardHeader muted />
        <p className="text-sm text-muted-foreground">
          Conforme você pratica, a {BRAND.name} mapeia o que já observou e o que ainda
          precisa observar.
        </p>
      </Card>
    )
  }

  return (
    <Card tone="surface" className={cn('p-5 space-y-4', className)}>
      <CardHeader />
      {strengths.length > 0 && <CompetencyGroup label="Fortes" themes={strengths} />}
      {weaknesses.length > 0 && (
        <CompetencyGroup label="A evoluir" themes={weaknesses} />
      )}
    </Card>
  )
}

function CardHeader({ muted = false }: { muted?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          'flex h-7 w-7 items-center justify-center rounded-lg bg-elevated',
          muted ? 'text-muted-foreground' : 'text-primary-soft',
        )}
      >
        <Award className="h-4 w-4" aria-hidden />
      </div>
      <h3 className="text-sm font-semibold text-foreground">Competências observadas</h3>
    </div>
  )
}

function CompetencyGroup({ label, themes }: { label: string; themes: ThemeScore[] }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {themes.map((theme) => (
          <TopicChip key={theme.theme}>
            <span className="truncate">{theme.theme}</span>
            <span
              className="ml-1.5 font-semibold tabular-nums"
              style={{ color: scoreHex(theme.score) }}
            >
              {theme.score}
            </span>
          </TopicChip>
        ))}
      </div>
    </div>
  )
}
