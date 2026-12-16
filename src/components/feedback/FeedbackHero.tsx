'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { Card } from '@/components/ui/legacy-card'
import { FeedbackDimensions } from '@/lib/service/client'
import { ScoreRing } from './ScoreRing'
import { scoreHex } from './scoreColors'

interface FeedbackHeroProps {
  score: number | null
  scoreBand: string
  headline: string
  dimensions: FeedbackDimensions
}

/**
 * The verdict block: score ring, the score band in words, the one-sentence
 * headline, and the two candidate-facing dimension meters.
 */
export function FeedbackHero({
  score,
  scoreBand,
  headline,
  dimensions,
}: FeedbackHeroProps) {
  return (
    <Card className="rounded-2xl bg-white/95 border border-slate-200 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center gap-6">
        {score === null ? (
          <div className="flex h-[168px] w-[168px] shrink-0 flex-col items-center justify-center rounded-full border border-dashed border-slate-300 bg-slate-50 px-4 text-center">
            <p className="text-sm font-semibold text-slate-900">
              Score indisponível
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Responda pelo menos 2 perguntas úteis para receber um score.
            </p>
          </div>
        ) : (
          <ScoreRing score={score} />
        )}
        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-700">
            {scoreBand}
          </p>
          <p className="text-lg sm:text-xl font-semibold text-slate-900 leading-snug">
            {headline}
          </p>
        </div>
      </div>

      {score !== null && (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Meter label="Comunicação" value={dimensions.communication} />
          <Meter label="Profundidade técnica" value={dimensions.technicalDepth} />
        </div>
      )}
    </Card>
  )
}

function Meter({ label, value }: { label: string; value: number }) {
  const clamped = Math.min(Math.max(value, 0), 100)
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold text-slate-900">{clamped}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: scoreHex(clamped) }}
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.9, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  )
}
