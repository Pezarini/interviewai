'use client'

import React from 'react'
import { Card } from '@/components/ui/legacy-card'
import { FeedbackSenioritySignal } from '@/lib/service/client'

interface SenioritySignalProps {
  signal: FeedbackSenioritySignal
}

/**
 * "How you came across" — the perceived level vs. the target level, with a
 * calibrated readout. This is the section that makes the AI feel intelligent.
 */
export function SenioritySignal({ signal }: SenioritySignalProps) {
  if (!signal.readout && !signal.perceived) {
    return null
  }

  return (
    <Card className="rounded-2xl bg-white/95 border border-slate-200 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-700">
        Como você se apresentou
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Chip label="Percebido" value={signal.perceived || '—'} tone="slate" />
        <span className="text-slate-300">→</span>
        <Chip label="Alvo" value={signal.target || '—'} tone="primary" />
      </div>

      {signal.readout && (
        <p className="mt-4 text-sm text-slate-700 leading-relaxed">
          {signal.readout}
        </p>
      )}
    </Card>
  )
}

function Chip({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: 'slate' | 'primary'
}) {
  const toneStyles =
    tone === 'primary'
      ? 'bg-primary-50 text-primary-800 border-primary-200'
      : 'bg-slate-50 text-slate-700 border-slate-200'
  return (
    <span
      className={`inline-flex items-baseline gap-1.5 rounded-full border px-3 py-1 ${toneStyles}`}
    >
      <span className="text-[10px] uppercase tracking-wide opacity-70">
        {label}
      </span>
      <span className="text-sm font-semibold">{value}</span>
    </span>
  )
}
