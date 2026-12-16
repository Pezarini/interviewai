'use client'

import React from 'react'
import { Card } from '@/components/ui/legacy-card'
import { FeedbackStrength } from '@/lib/service/client'

interface StrengthsSectionProps {
  strengths: FeedbackStrength[]
}

export function StrengthsSection({ strengths }: StrengthsSectionProps) {
  if (strengths.length === 0) {
    return null
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-emerald-700">
        O que você fez bem
      </h2>
      <div className="space-y-3">
        {strengths.map((strength, index) => (
          <Card
            key={index}
            className="rounded-2xl border-l-4 border-l-emerald-400 border-y border-r border-slate-200 bg-white/95 shadow-sm"
          >
            <p className="text-sm font-semibold text-slate-900">
              {strength.title}
            </p>
            {strength.evidence && (
              <p className="mt-1.5 text-sm text-slate-600 italic leading-relaxed">
                “{strength.evidence}”
              </p>
            )}
          </Card>
        ))}
      </div>
    </section>
  )
}
