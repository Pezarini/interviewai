import type { InterviewSession } from '@/lib/service/client'
import {
  deriveOverallScore,
  isScoredCompletedSession,
  type OverallScoreKpi,
  type StatDelta,
} from './derive-metrics'

export type ReadinessState = 'noData' | 'single' | 'history'

export interface ThemeScore {
  theme: string
  score: number
}

export interface ReadinessView {
  state: ReadinessState
  /** Most recent overall score + delta vs. the previous interview. */
  performance: OverallScoreKpi
  /** Weakest practiced theme — the coaching pointer for the next interview. */
  nextFocus: ThemeScore | null
  strengths: ThemeScore[]
  weaknesses: ThemeScore[]
  completedCount: number
}

const TOP_N = 3
const BOTTOM_N = 3

/**
 * Average score per theme across all completed sessions (any interviewType,
 * matching the dashboard), sorted by score descending. Reads the persisted
 * `themeBreakdown.score` — never recomputes from raw turn scores — so the
 * readiness numbers stay consistent with the feedback screen.
 */
function averageThemeScores(sessions: InterviewSession[]): ThemeScore[] {
  const buckets = new Map<string, number[]>()
  for (const s of sessions) {
    if (!isScoredCompletedSession(s) || !s.feedback) continue
    for (const t of s.feedback.themeBreakdown ?? []) {
      const list = buckets.get(t.theme) ?? []
      list.push(t.score)
      buckets.set(t.theme, list)
    }
  }
  return Array.from(buckets.entries())
    .map(([theme, scores]) => ({
      theme,
      score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    }))
    .sort((a, b) => b.score - a.score)
}

export function deriveReadiness(sessions: InterviewSession[]): ReadinessView {
  const completedCount = sessions.filter(isScoredCompletedSession).length

  const performance = deriveOverallScore(sessions)
  const ranked = averageThemeScores(sessions)

  const strengths = ranked.slice(0, TOP_N)
  const weaknesses = ranked
    .slice(TOP_N)
    .sort((a, b) => a.score - b.score)
    .slice(0, BOTTOM_N)
  const nextFocus = ranked.length > 0 ? ranked[ranked.length - 1] : null

  const state: ReadinessState =
    completedCount === 0 ? 'noData' : completedCount === 1 ? 'single' : 'history'

  return { state, performance, nextFocus, strengths, weaknesses, completedCount }
}

export interface SessionEvolution {
  /** This session's overall score (persisted value). */
  score: number | null
  /** Delta vs. the session completed immediately before this one. Null if first. */
  delta: StatDelta | null
  /** This session's weakest theme — the coaching pointer for the next round. */
  weakestTheme: ThemeScore | null
  isFirst: boolean
}

function toDelta(value: number): StatDelta {
  return { value, tone: value > 0 ? 'up' : value < 0 ? 'down' : 'neutral' }
}

/**
 * Evolution of a *specific* (viewed) session relative to its chronological
 * predecessor — correct whether the user just finished it or is reviewing an
 * older one from history. Reads persisted scores only.
 */
export function deriveSessionEvolution(
  session: InterviewSession,
  allSessions: InterviewSession[],
): SessionEvolution {
  const score = isScoredCompletedSession(session)
    ? (session.feedback?.overallScore as number)
    : null

  const previous =
    session.completedAt == null
      ? null
      : allSessions
          .filter(
            (s) =>
              s.id !== session.id &&
              isScoredCompletedSession(s) &&
              s.completedAt != null &&
              new Date(s.completedAt).getTime() <
                new Date(session.completedAt as string).getTime(),
          )
          .sort(
            (a, b) =>
              new Date(b.completedAt as string).getTime() -
              new Date(a.completedAt as string).getTime(),
          )[0] ?? null

  const delta =
    previous && score != null && previous.feedback?.overallScore != null
      ? toDelta(score - previous.feedback.overallScore)
      : null

  const themes = isScoredCompletedSession(session)
    ? session.feedback?.themeBreakdown ?? []
    : []
  const weakestTheme =
    themes.length > 0
      ? themes
          .map((t) => ({ theme: t.theme, score: t.score }))
          .sort((a, b) => a.score - b.score)[0]
      : null

  return { score, delta, weakestTheme, isFirst: previous === null }
}
