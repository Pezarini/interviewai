import assert from 'node:assert/strict'
import { deriveDashboardMetrics } from './derive-metrics'
import type { InterviewSession } from '@/lib/service/client'

function completedSession(
  id: string,
  completedAt: string,
  overallScore: number | null,
  scoreStatus: 'AVAILABLE' | 'INSUFFICIENT_EVIDENCE',
  themes: Array<[string, number]>,
): InterviewSession {
  return {
    id,
    status: 'COMPLETED',
    mode: 'TEXT',
    interviewType: 'TECHNICAL',
    createdAt: completedAt,
    startedAt: completedAt,
    completedAt,
    lastActivityAt: completedAt,
    progress: { answeredTurns: 0, totalTurns: 8, remainingTurns: 8 },
    turns: [],
    feedback: {
      overallScore,
      scoreStatus,
      scoreBand:
        scoreStatus === 'INSUFFICIENT_EVIDENCE'
          ? 'Score indisponível'
          : 'Sólido para Pleno',
      headline: '',
      senioritySignal: { perceived: '', target: '', readout: '' },
      dimensions: { communication: 0, technicalDepth: 0 },
      strengths: [],
      growthAreas: [],
      themeBreakdown: themes.map(([theme, score]) => ({
        theme,
        score,
        verdict: '',
      })),
      nextSteps: themes.map(([theme]) => ({
        action: `Praticar ${theme}`,
        why: '',
      })),
      closingNote: '',
    },
  } as unknown as InterviewSession
}

const metrics = deriveDashboardMetrics([
  completedSession('old', '2026-05-20T10:00:00.000Z', 60, 'AVAILABLE', [
    ['APIs', 60],
  ]),
  completedSession(
    'insufficient',
    '2026-05-25T10:00:00.000Z',
    null,
    'INSUFFICIENT_EVIDENCE',
    [['Redis', 5]],
  ),
  completedSession('latest', '2026-06-01T10:00:00.000Z', 70, 'AVAILABLE', [
    ['APIs', 70],
  ]),
])

// Volume metrics count by raw status: the insufficient session IS a completion.
assert.equal(metrics.kpis.completedCount.value, 3)
// Quality metrics ignore it: the score reflects only AVAILABLE feedback.
assert.equal(metrics.kpis.overallScore.value, 70)
assert.deepEqual(metrics.kpis.overallScore.delta, { value: 10, tone: 'up' })
assert.equal(metrics.kpis.completionRate.value, 1)
assert.deepEqual(metrics.focusArea, {
  theme: 'APIs',
  averageScore: 65,
  nextSteps: ['Praticar APIs'],
})
assert.match(metrics.recommendation ?? '', /APIs/)

console.log('derive-metrics: all assertions passed')
