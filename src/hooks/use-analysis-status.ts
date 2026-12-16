'use client'

import * as React from 'react'

import { api } from '@/lib/service/client'
import type { AnalysisStatusView } from '@/lib/service/resume-intelligence.types'

const POLL_INTERVAL_MS = 2500

function isInProgress(view: AnalysisStatusView | null): boolean {
  return view?.status === 'PENDING' || view?.status === 'RUNNING'
}

export interface UseAnalysisStatusResult {
  view: AnalysisStatusView | null
  loading: boolean
  error: string | null
  retrying: boolean
  /** Reseta estágios falhos/presos no backend e retoma o polling. */
  retry: () => Promise<void>
}

/**
 * Polling do status da análise (tela 5). Encadeado por setTimeout enquanto
 * PENDING/RUNNING; para em READY/FAILED; pausa quando a aba está oculta e
 * retoma (com fetch imediato) quando volta a ficar visível. O backend é o
 * orquestrador — este hook apenas observa o estado persistido.
 */
export function useAnalysisStatus(analysisId?: string): UseAnalysisStatusResult {
  const [view, setView] = React.useState<AnalysisStatusView | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [retrying, setRetrying] = React.useState(false)

  const timerRef = React.useRef<number | null>(null)
  const activeRef = React.useRef(false)

  const clearTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const poll = React.useCallback(async () => {
    if (!analysisId || !activeRef.current) return

    try {
      const next = await api.resumeIntelligence.analyses.getStatus(analysisId)
      if (!activeRef.current) return

      setView(next)
      setError(null)
      setLoading(false)

      if (isInProgress(next) && !document.hidden) {
        clearTimer()
        timerRef.current = window.setTimeout(() => void poll(), POLL_INTERVAL_MS)
      }
    } catch (fetchError) {
      if (!activeRef.current) return
      setLoading(false)
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : 'Não foi possível carregar o status da análise.',
      )
    }
  }, [analysisId, clearTimer])

  React.useEffect(() => {
    if (!analysisId) return

    activeRef.current = true
    setLoading(true)
    void poll()

    const onVisibilityChange = () => {
      if (!document.hidden && activeRef.current) {
        // Volta do background: busca imediata e reagenda se ainda em progresso.
        clearTimer()
        void poll()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      activeRef.current = false
      clearTimer()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [analysisId, poll, clearTimer])

  const retry = React.useCallback(async () => {
    if (!analysisId || retrying) return

    setRetrying(true)
    setError(null)
    try {
      await api.resumeIntelligence.analyses.retry(analysisId)
      clearTimer()
      await poll()
    } catch (retryError) {
      setError(
        retryError instanceof Error
          ? retryError.message
          : 'Não foi possível reprocessar a análise.',
      )
    } finally {
      setRetrying(false)
    }
  }, [analysisId, retrying, poll, clearTimer])

  return { view, loading, error, retrying, retry }
}
