'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import { api, type InterviewSession, type ResumeProfile } from '@/lib/service/client'
import {
  deriveDashboardMetrics,
  getInsightOfTheDay,
  type DashboardMetrics,
} from '@/lib/analytics/derive-metrics'

interface DashboardData {
  sessions: InterviewSession[]
  resume: ResumeProfile | null
  metrics: DashboardMetrics
  insightOfTheDay: string
  activeSession: InterviewSession | null
}

interface UseDashboardDataResult {
  data: DashboardData
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

const emptyData = (): Pick<DashboardData, 'sessions' | 'resume' | 'activeSession'> => ({
  sessions: [],
  resume: null,
  activeSession: null,
})

export function useDashboardData(): UseDashboardDataResult {
  const [state, setState] = useState<{
    sessions: InterviewSession[]
    resume: ResumeProfile | null
    loading: boolean
    error: string | null
  }>({ sessions: [], resume: null, loading: true, error: null })

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    const [sessionsResult, resumeResult] = await Promise.allSettled([
      api.interviews.list(),
      api.resume.get(),
    ])

    const sessions =
      sessionsResult.status === 'fulfilled' ? sessionsResult.value ?? [] : []
    const resume = resumeResult.status === 'fulfilled' ? resumeResult.value ?? null : null

    const error =
      sessionsResult.status === 'rejected'
        ? (sessionsResult.reason as Error)?.message ?? 'Falha ao carregar entrevistas.'
        : null

    setState({ sessions, resume, loading: false, error })
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const data = useMemo<DashboardData>(() => {
    const metrics = deriveDashboardMetrics(state.sessions)
    const activeSession =
      state.sessions.find((s) => s.status === 'IN_PROGRESS') ?? null

    return {
      ...emptyData(),
      sessions: state.sessions,
      resume: state.resume,
      metrics,
      insightOfTheDay: getInsightOfTheDay(),
      activeSession,
    }
  }, [state.sessions, state.resume])

  return {
    data,
    loading: state.loading,
    error: state.error,
    refetch: load,
  }
}
