'use client'

import React from 'react'
import { Card } from '@/components/ui/legacy-card'
import { FeedbackNextStep } from '@/lib/service/client'

interface NextStepsSectionProps {
  nextSteps: FeedbackNextStep[]
}

export function NextStepsSection({ nextSteps }: NextStepsSectionProps) {
  if (nextSteps.length === 0) {
    return null
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-sky-700">
        Seus próximos passos
      </h2>
      <Card className="rounded-2xl bg-white/95 border border-slate-200 shadow-sm">
        <ol className="space-y-4">
          {nextSteps.map((step, index) => (
            <li key={index} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700">
                {index + 1}
              </span>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-slate-900">
                  {step.action}
                </p>
                {step.why && (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {step.why}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </section>
  )
}
