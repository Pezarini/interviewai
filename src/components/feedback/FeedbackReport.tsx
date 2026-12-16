'use client'

import React from 'react'
import { InterviewFeedback } from '@/lib/service/client'
import { Reveal } from './Reveal'
import { FeedbackHero } from './FeedbackHero'
import { SenioritySignal } from './SenioritySignal'
import { StrengthsSection } from './StrengthsSection'
import { GrowthAreasSection } from './GrowthAreasSection'
import { ThemeBreakdownSection } from './ThemeBreakdownSection'
import { NextStepsSection } from './NextStepsSection'
import { ClosingNote } from './ClosingNote'

interface FeedbackReportProps {
  feedback: InterviewFeedback
  footer?: React.ReactNode
}

export function FeedbackReport({ feedback, footer }: FeedbackReportProps) {
  let step = 0
  const next = () => (step++ * 0.12)

  return (
    <div className="space-y-5">
      <Reveal delay={next()}>
        <FeedbackHero
          score={feedback.overallScore}
          scoreBand={feedback.scoreBand}
          headline={feedback.headline}
          dimensions={feedback.dimensions}
        />
      </Reveal>

      <Reveal delay={next()}>
        <StrengthsSection strengths={feedback.strengths} />
      </Reveal>

      <Reveal delay={next()}>
        <SenioritySignal signal={feedback.senioritySignal} />
      </Reveal>

      <Reveal delay={next()}>
        <GrowthAreasSection growthAreas={feedback.growthAreas} />
      </Reveal>

      <Reveal delay={next()}>
        <ThemeBreakdownSection themes={feedback.themeBreakdown} />
      </Reveal>

      <Reveal delay={next()}>
        <NextStepsSection nextSteps={feedback.nextSteps} />
      </Reveal>

      <Reveal delay={next()}>
        <ClosingNote note={feedback.closingNote} />
      </Reveal>

      {footer && <Reveal delay={next()}>{footer}</Reveal>}
    </div>
  )
}
