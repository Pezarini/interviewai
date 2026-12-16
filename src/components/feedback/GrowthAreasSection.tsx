'use client'

import React from 'react'
import { Card } from '@/components/ui/legacy-card'
import { FeedbackGrowthArea, FeedbackPriority } from '@/lib/service/client'

interface GrowthAreasSectionProps {
  growthAreas: FeedbackGrowthArea[]
}

const PRIORITY_LABEL: Record<FeedbackPriority, string> = {
  high: 'Prioridade alta',
  medium: 'Prioridade média',
  low: 'Prioridade baixa',
}

const PRIORITY_STYLE: Record<FeedbackPriority, string> = {
  high: 'bg-amber-100 text-amber-800',
  medium: 'bg-slate-100 text-slate-600',
  low: 'bg-slate-100 text-slate-500',
}

const PRIORITY_ORDER: Record<FeedbackPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
}

/** Coaching, not judgment: what happened → why it matters → how to fix it. */
export function GrowthAreasSection({ growthAreas }: GrowthAreasSectionProps) {
  if (growthAreas.length === 0) {
    return null
  }

  const ordered = [...growthAreas].sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
  )

  return (
    <section className="space-y-3">
      <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-amber-700">
        Onde evoluir
      </h2>
      <div className="space-y-3">
        {ordered.map((area, index) => (
          <Card
            key={index}
            className="rounded-2xl border-l-4 border-l-amber-400 border-y border-r border-slate-200 bg-white/95 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900">
                {area.title}
              </p>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${PRIORITY_STYLE[area.priority]}`}
              >
                {PRIORITY_LABEL[area.priority]}
              </span>
            </div>
            <dl className="mt-3 space-y-2 text-sm">
              <Line label="O que aconteceu" value={area.whatHappened} />
              <Line label="Por que importa" value={area.soWhat} />
              <Line label="Como evoluir" value={area.fix} accent />
            </dl>
          </Card>
        ))}
      </div>
    </section>
  )
}

function Line({
  label,
  value,
  accent,
}: {
  label: string
  value: string
  accent?: boolean
}) {
  if (!value) {
    return null
  }
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd
        className={`leading-relaxed ${accent ? 'text-slate-900 font-medium' : 'text-slate-600'}`}
      >
        {value}
      </dd>
    </div>
  )
}
