'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { Card } from '@/components/ui/legacy-card'
import { FeedbackThemeBreakdown } from '@/lib/service/client'
import { scoreHex } from './scoreColors'

interface ThemeBreakdownSectionProps {
  themes: FeedbackThemeBreakdown[]
}

/** Per-theme readout — proof that the AI tracked the whole interview. */
export function ThemeBreakdownSection({ themes }: ThemeBreakdownSectionProps) {
  if (themes.length === 0) {
    return null
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
        Desempenho por tema
      </h2>
      <Card className="rounded-2xl bg-white/95 border border-slate-200 shadow-sm">
        <div className="divide-y divide-slate-100">
          {themes.map((theme, index) => {
            const score = Math.min(Math.max(theme.score, 0), 100)
            return (
              <div key={index} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-900">
                    {theme.theme}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">
                    {score}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: scoreHex(score) }}
                    initial={{ width: 0 }}
                    animate={{ width: `${score}%` }}
                    transition={{
                      duration: 0.8,
                      delay: 0.15 + index * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                </div>
                {theme.verdict && (
                  <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                    {theme.verdict}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </Card>
    </section>
  )
}
