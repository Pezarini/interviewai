import assert from 'node:assert/strict'
import { deriveReadiness, deriveSessionEvolution } from './derive-readiness'
import type { InterviewSession } from '@/lib/service/client'

function session(
  id: string,
  completedAt: string | null,
  overallScore: number | null,
  themes: Array<[string, number]>,
  scoreStatus: 'AVAILABLE' | 'INSUFFICIENT_EVIDENCE' = 'AVAILABLE',
): InterviewSession {
  return {
    id,
    status: completedAt ? 'COMPLETED' : 'IN_PROGRESS',
    mode: 'TEXT',
    interviewType: 'TECHNICAL',
    createdAt: completedAt ?? '2026-06-01T10:00:00.000Z',
    startedAt: completedAt ?? '2026-06-01T10:00:00.000Z',
    completedAt,
    lastActivityAt: completedAt ?? '2026-06-01T10:00:00.000Z',
    progress: { answeredTurns: 0, totalTurns: 0, remainingTurns: 0 },
    turns: [],
    feedback:
      overallScore === null && scoreStatus !== 'INSUFFICIENT_EVIDENCE'
        ? null
        : ({
            overallScore,
            scoreStatus,
            scoreBand:
              scoreStatus === 'INSUFFICIENT_EVIDENCE'
                ? 'Score indisponível'
                : 'Sólido para Pleno',
            themeBreakdown: themes.map(([theme, score]) => ({
              theme,
              score,
              verdict: '',
            })),
          } as unknown as InterviewSession['feedback']),
  } as unknown as InterviewSession
}

// --- noData: no completed sessions ---
{
  const view = deriveReadiness([])
  assert.equal(view.state, 'noData')
  assert.equal(view.completedCount, 0)
  assert.equal(view.performance.value, null)
  assert.equal(view.performance.delta, null)
  assert.equal(view.nextFocus, null)
  assert.deepEqual(view.strengths, [])
  assert.deepEqual(view.weaknesses, [])
}

// --- insufficient evidence feedback is not readiness data ---
{
  const view = deriveReadiness([
    session('s1', '2026-05-26T10:00:00.000Z', 61, [
      ['APIs', 66],
      ['Arquitetura', 46],
    ]),
    session(
      'empty',
      '2026-06-02T10:00:00.000Z',
      null,
      [['Redis e Cache', 5]],
      'INSUFFICIENT_EVIDENCE',
    ),
  ])

  assert.equal(view.state, 'single')
  assert.equal(view.completedCount, 1)
  assert.equal(view.performance.value, 61)
  assert.deepEqual(view.nextFocus, { theme: 'Arquitetura', score: 46 })
}

// --- noData: only an IN_PROGRESS session (no feedback) ---
{
  const view = deriveReadiness([session('s0', null, null, [])])
  assert.equal(view.state, 'noData')
  assert.equal(view.completedCount, 0)
}

// --- single: 1 completed session, score but no delta ---
{
  const view = deriveReadiness([
    session('s1', '2026-05-26T10:00:00.000Z', 61, [
      ['APIs', 66],
      ['Banco de Dados', 60],
      ['Arquitetura', 46],
      ['Clean Code', 58],
      ['Redis e Cache', 52],
    ]),
  ])
  assert.equal(view.state, 'single')
  assert.equal(view.completedCount, 1)
  assert.equal(view.performance.value, 61)
  assert.equal(view.performance.delta, null)
  assert.deepEqual(view.nextFocus, { theme: 'Arquitetura', score: 46 })
  assert.deepEqual(view.strengths, [
    { theme: 'APIs', score: 66 },
    { theme: 'Banco de Dados', score: 60 },
    { theme: 'Clean Code', score: 58 },
  ])
  assert.deepEqual(view.weaknesses, [
    { theme: 'Arquitetura', score: 46 },
    { theme: 'Redis e Cache', score: 52 },
  ])
}

// --- history: >=2 completed, delta + averaged theme ranking ---
{
  const view = deriveReadiness([
    session('s1', '2026-05-26T10:00:00.000Z', 61, [
      ['APIs', 66],
      ['Banco de Dados', 60],
      ['Arquitetura', 46],
      ['Clean Code', 58],
      ['Redis e Cache', 52],
    ]),
    session('s2', '2026-06-02T10:00:00.000Z', 68, [
      ['APIs', 78],
      ['Banco de Dados', 72],
      ['Arquitetura', 48],
      ['Clean Code', 58],
      ['Redis e Cache', 54],
    ]),
  ])
  assert.equal(view.state, 'history')
  assert.equal(view.completedCount, 2)
  assert.equal(view.performance.value, 68)
  assert.deepEqual(view.performance.delta, { value: 7, tone: 'up' })
  assert.deepEqual(view.nextFocus, { theme: 'Arquitetura', score: 47 })
  assert.deepEqual(view.strengths, [
    { theme: 'APIs', score: 72 },
    { theme: 'Banco de Dados', score: 66 },
    { theme: 'Clean Code', score: 58 },
  ])
  assert.deepEqual(view.weaknesses, [
    { theme: 'Arquitetura', score: 47 },
    { theme: 'Redis e Cache', score: 53 },
  ])
}

// --- deriveSessionEvolution: delta relative to the viewed session ---
{
  const a = session('a', '2026-05-26T10:00:00.000Z', 61, [
    ['APIs', 66],
    ['Arquitetura', 46],
    ['Redis e Cache', 52],
  ])
  const b = session('b', '2026-06-02T10:00:00.000Z', 68, [
    ['APIs', 78],
    ['Arquitetura', 48],
    ['Redis e Cache', 54],
  ])

  // Oldest session: no predecessor → first, no delta, its own weakest theme.
  const evoA = deriveSessionEvolution(a, [a, b])
  assert.equal(evoA.isFirst, true)
  assert.equal(evoA.delta, null)
  assert.equal(evoA.score, 61)
  assert.deepEqual(evoA.weakestTheme, { theme: 'Arquitetura', score: 46 })

  // Later session: delta vs. its chronological predecessor (a), own weakest theme.
  const evoB = deriveSessionEvolution(b, [a, b])
  assert.equal(evoB.isFirst, false)
  assert.equal(evoB.score, 68)
  assert.deepEqual(evoB.delta, { value: 7, tone: 'up' })
  assert.deepEqual(evoB.weakestTheme, { theme: 'Arquitetura', score: 48 })
}

// --- deriveSessionEvolution: insufficient feedback has no score or weakest theme ---
{
  const a = session('a', '2026-05-26T10:00:00.000Z', 61, [
    ['APIs', 66],
    ['Arquitetura', 46],
  ])
  const insufficient = session(
    'insufficient',
    '2026-06-02T10:00:00.000Z',
    null,
    [['Redis e Cache', 5]],
    'INSUFFICIENT_EVIDENCE',
  )

  const evo = deriveSessionEvolution(insufficient, [a, insufficient])
  assert.equal(evo.score, null)
  assert.equal(evo.delta, null)
  assert.equal(evo.weakestTheme, null)
}

console.log('derive-readiness: all assertions passed')
