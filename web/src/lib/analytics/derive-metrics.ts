import { differenceInCalendarDays, startOfDay, startOfMonth, subMonths } from 'date-fns'

import type { InterviewSession } from '@/lib/service/client'
import { BRAND } from '@/lib/brand'

export type DeltaTone = 'up' | 'down' | 'neutral'

export interface StatDelta {
  value: number
  tone: DeltaTone
}

export interface OverallScoreKpi {
  value: number | null
  delta: StatDelta | null
}

export interface CountKpi {
  value: number
  delta: StatDelta | null
}

export interface RateKpi {
  value: number // 0..1
  delta: StatDelta | null
}

export interface DurationKpi {
  value: number | null // minutes
  delta: StatDelta | null
}

export interface KpiSet {
  overallScore: OverallScoreKpi
  completedCount: CountKpi
  completionRate: RateKpi
  avgDurationMin: DurationKpi
}

export interface StreakInfo {
  current: number
  best: number
}

export interface FocusArea {
  theme: string
  averageScore: number
  nextSteps: string[]
}

export interface DashboardMetrics {
  kpis: KpiSet
  streak: StreakInfo
  focusArea: FocusArea | null
  recommendation: string | null
  recents: InterviewSession[]
  hasAnyCompleted: boolean
}

const COMPLETED = 'COMPLETED'

/**
 * A completed session whose feedback carries a real, usable score. This is the
 * "quality" predicate — used by score/evolution/theme metrics so that empty
 * interviews (INSUFFICIENT_EVIDENCE) never pollute credibility numbers. Volume
 * metrics (count, rate, duration, streak) intentionally use raw `status` instead.
 */
export function isScoredCompletedSession(s: InterviewSession): boolean {
  return (
    s.status === COMPLETED &&
    s.feedback?.scoreStatus !== 'INSUFFICIENT_EVIDENCE' &&
    typeof s.feedback?.overallScore === 'number' &&
    Number.isFinite(s.feedback.overallScore)
  )
}

function toneFor(diff: number): DeltaTone {
  if (diff > 0) return 'up'
  if (diff < 0) return 'down'
  return 'neutral'
}

function isInMonth(date: Date, month: Date): boolean {
  return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth()
}

function sessionDurationMin(s: InterviewSession): number | null {
  if (!s.startedAt || !s.completedAt) return null
  const start = new Date(s.startedAt).getTime()
  const end = new Date(s.completedAt).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null
  return (end - start) / 60_000
}

export function deriveOverallScore(sessions: InterviewSession[]): OverallScoreKpi {
  const completed = sessions
    .filter(isScoredCompletedSession)
    .sort(
      (a, b) =>
        new Date(b.completedAt ?? b.lastActivityAt ?? b.startedAt).getTime() -
        new Date(a.completedAt ?? a.lastActivityAt ?? a.startedAt).getTime(),
    )

  if (completed.length === 0) return { value: null, delta: null }

  const last = completed[0].feedback!.overallScore as number
  if (completed.length === 1) return { value: last, delta: null }

  const prev = completed[1].feedback!.overallScore as number
  const diff = last - prev
  return { value: last, delta: { value: diff, tone: toneFor(diff) } }
}

export function deriveCompletedCount(
  sessions: InterviewSession[],
  now: Date = new Date(),
): CountKpi {
  const completed = sessions.filter((s) => s.status === COMPLETED)
  const thisMonth = startOfMonth(now)
  const lastMonth = startOfMonth(subMonths(now, 1))

  const thisCount = completed.filter((s) =>
    isInMonth(new Date(s.completedAt ?? s.startedAt), thisMonth),
  ).length
  const lastCount = completed.filter((s) =>
    isInMonth(new Date(s.completedAt ?? s.startedAt), lastMonth),
  ).length

  const value = completed.length
  if (lastCount === 0 && thisCount === 0) return { value, delta: null }
  const diff = thisCount - lastCount
  return { value, delta: { value: diff, tone: toneFor(diff) } }
}

export function deriveCompletionRate(
  sessions: InterviewSession[],
  now: Date = new Date(),
): RateKpi {
  const safeRate = (completed: number, total: number) => (total === 0 ? 0 : completed / total)

  const value = safeRate(
    sessions.filter((s) => s.status === COMPLETED).length,
    sessions.length,
  )

  const thisMonth = startOfMonth(now)
  const lastMonth = startOfMonth(subMonths(now, 1))

  const inThis = sessions.filter((s) => isInMonth(new Date(s.startedAt), thisMonth))
  const inLast = sessions.filter((s) => isInMonth(new Date(s.startedAt), lastMonth))

  if (inThis.length === 0 || inLast.length === 0) {
    return { value, delta: null }
  }

  const thisRate = safeRate(inThis.filter((s) => s.status === COMPLETED).length, inThis.length)
  const lastRate = safeRate(inLast.filter((s) => s.status === COMPLETED).length, inLast.length)
  const diff = thisRate - lastRate
  return { value, delta: { value: diff, tone: toneFor(diff) } }
}

export function deriveAvgDuration(
  sessions: InterviewSession[],
  now: Date = new Date(),
): DurationKpi {
  const completed = sessions.filter((s) => s.status === COMPLETED)
  const allDurations = completed.map(sessionDurationMin).filter((d): d is number => d !== null)
  if (allDurations.length === 0) return { value: null, delta: null }

  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
  const value = avg(allDurations)

  const thisMonth = startOfMonth(now)
  const lastMonth = startOfMonth(subMonths(now, 1))

  const thisDur = completed
    .filter((s) => isInMonth(new Date(s.completedAt ?? s.startedAt), thisMonth))
    .map(sessionDurationMin)
    .filter((d): d is number => d !== null)
  const lastDur = completed
    .filter((s) => isInMonth(new Date(s.completedAt ?? s.startedAt), lastMonth))
    .map(sessionDurationMin)
    .filter((d): d is number => d !== null)

  if (thisDur.length === 0 || lastDur.length === 0) {
    return { value, delta: null }
  }

  const diff = avg(thisDur) - avg(lastDur)
  return { value, delta: { value: diff, tone: toneFor(-diff) } } // lower is better → invert tone
}

export function deriveStreak(
  sessions: InterviewSession[],
  now: Date = new Date(),
): StreakInfo {
  if (sessions.length === 0) return { current: 0, best: 0 }

  const dayKeys = Array.from(
    new Set(sessions.map((s) => startOfDay(new Date(s.startedAt)).getTime())),
  ).sort((a, b) => a - b)

  if (dayKeys.length === 0) return { current: 0, best: 0 }

  // best streak: longest run of consecutive days
  let best = 1
  let run = 1
  for (let i = 1; i < dayKeys.length; i++) {
    const diff = differenceInCalendarDays(new Date(dayKeys[i]), new Date(dayKeys[i - 1]))
    if (diff === 1) {
      run += 1
      if (run > best) best = run
    } else {
      run = 1
    }
  }

  // current streak: chain ending today or yesterday
  const today = startOfDay(now).getTime()
  const lastDay = dayKeys[dayKeys.length - 1]
  const gapFromToday = differenceInCalendarDays(new Date(today), new Date(lastDay))

  let current = 0
  if (gapFromToday <= 1) {
    current = 1
    for (let i = dayKeys.length - 2; i >= 0; i--) {
      const diff = differenceInCalendarDays(
        new Date(dayKeys[i + 1]),
        new Date(dayKeys[i]),
      )
      if (diff === 1) current += 1
      else break
    }
  }

  return { current, best }
}

export function deriveFocusArea(sessions: InterviewSession[]): FocusArea | null {
  const buckets = new Map<string, number[]>()

  for (const s of sessions) {
    if (!isScoredCompletedSession(s) || !s.feedback) continue
    for (const t of s.feedback.themeBreakdown ?? []) {
      const list = buckets.get(t.theme) ?? []
      list.push(t.score)
      buckets.set(t.theme, list)
    }
  }

  if (buckets.size === 0) return null

  let weakest: { theme: string; avg: number } | null = null
  for (const [theme, scores] of buckets) {
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length
    if (!weakest || avg < weakest.avg) weakest = { theme, avg }
  }

  if (!weakest) return null

  const completedDesc = [...sessions]
    .filter(isScoredCompletedSession)
    .sort(
      (a, b) =>
        new Date(b.completedAt ?? b.startedAt).getTime() -
        new Date(a.completedAt ?? a.startedAt).getTime(),
    )
    .slice(0, 3)

  const seen = new Set<string>()
  const nextSteps: string[] = []
  for (const s of completedDesc) {
    for (const step of s.feedback?.nextSteps ?? []) {
      const key = step.action.trim().toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      nextSteps.push(step.action.trim())
      if (nextSteps.length >= 3) break
    }
    if (nextSteps.length >= 3) break
  }

  return { theme: weakest.theme, averageScore: weakest.avg, nextSteps }
}

export function deriveRecommendation(sessions: InterviewSession[]): string | null {
  const themeAverages = new Map<string, number[]>()
  for (const s of sessions) {
    if (!isScoredCompletedSession(s) || !s.feedback) continue
    for (const t of s.feedback.themeBreakdown ?? []) {
      const arr = themeAverages.get(t.theme) ?? []
      arr.push(t.score)
      themeAverages.set(t.theme, arr)
    }
  }
  if (themeAverages.size === 0) return null

  const ranked = Array.from(themeAverages.entries())
    .map(([theme, scores]) => ({
      theme,
      avg: scores.reduce((a, b) => a + b, 0) / scores.length,
    }))
    .sort((a, b) => a.avg - b.avg)

  const first = ranked[0]?.theme
  const second = ranked[1]?.theme
  if (!first) return null
  if (!second) {
    return `Com base nas suas últimas entrevistas, a ${BRAND.name} quer observar ${first} mais de perto.`
  }
  return `Com base nas suas últimas entrevistas, a ${BRAND.name} quer observar ${first} e ${second} mais de perto.`
}

export function deriveRecents(sessions: InterviewSession[], limit = 5): InterviewSession[] {
  return [...sessions]
    .sort(
      (a, b) =>
        new Date(b.lastActivityAt ?? b.completedAt ?? b.startedAt).getTime() -
        new Date(a.lastActivityAt ?? a.completedAt ?? a.startedAt).getTime(),
    )
    .slice(0, limit)
}

export function deriveDashboardMetrics(
  sessions: InterviewSession[],
  now: Date = new Date(),
): DashboardMetrics {
  return {
    kpis: {
      overallScore: deriveOverallScore(sessions),
      completedCount: deriveCompletedCount(sessions, now),
      completionRate: deriveCompletionRate(sessions, now),
      avgDurationMin: deriveAvgDuration(sessions, now),
    },
    streak: deriveStreak(sessions, now),
    focusArea: deriveFocusArea(sessions),
    recommendation: deriveRecommendation(sessions),
    recents: deriveRecents(sessions),
    hasAnyCompleted: sessions.some((s) => s.status === COMPLETED),
  }
}

const INSIGHTS: string[] = [
  'Quem faz 3+ entrevistas por semana evolui de forma mais consistente.',
  'Estruturar a resposta antes de falar reduz em 40% o tempo de hesitação.',
  'Trazer exemplos concretos do dia-a-dia dobra a percepção de senioridade.',
  'Falar de trade-offs em vez de "a melhor solução" diferencia pleno de sênior.',
  'Pedir 5 segundos para pensar é melhor observado do que começar errado.',
  'Validar requisitos antes de codar é o maior diferencial em entrevistas técnicas.',
  `Encerrar respostas com o impacto/resultado fixa melhor a leitura da ${BRAND.name}.`,
]

export function getInsightOfTheDay(date: Date = new Date()): string {
  const dayIndex = Math.floor(date.getTime() / 86_400_000)
  return INSIGHTS[Math.abs(dayIndex) % INSIGHTS.length]
}
