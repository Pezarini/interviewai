'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { checkAuth } from '@/lib/auth-helpers'
import { api } from '@/lib/service/client'
import type { InterviewSession, InterviewType } from '@/lib/service/types'
import { OnboardingModal } from '@/components/onboarding/OnboardingModal'

import {
  InterviewWorkspace,
  type SubmitHandler,
} from '@/components/interview/workspace/InterviewWorkspace'
import { PreSessionLauncher } from '@/components/interview/workspace/PreSessionLauncher'

export default function InterviewPage() {
  const router = useRouter()
  const [booting, setBooting] = useState(true)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [starting, setStarting] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void bootstrap()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const bootstrap = async () => {
    if (!checkAuth()) {
      router.push('/auth/signin')
      return
    }

    try {
      const { hasProfile } = await api.onboarding.checkOnboardingStatus()
      if (!hasProfile) setShowOnboarding(true)
    } catch {
      // Non-fatal: backend will respond 400 if profile missing during create()
    }

    try {
      const active = await api.interviews.getActive()
      if (active) setSession(active)
    } catch (err) {
      console.error('Error loading active interview:', err)
    } finally {
      setBooting(false)
    }
  }

  const handleStart = async (type: InterviewType) => {
    if (showOnboarding) return
    setStarting(true)
    setError(null)
    try {
      const created = await api.interviews.create(type)
      const started = await api.interviews.start(created.session.id)
      setSession(started.session)
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Não foi possível iniciar a entrevista.'
      setError(message)
    } finally {
      setStarting(false)
    }
  }

  const handleSubmit: SubmitHandler = useCallback(
    async (payload) => {
      if (!session) return { done: false }
      const composed = composeAnswerText(payload)
      if (!composed) return { done: false }

      try {
        const result = await api.interviews.answer(session.id, composed)
        setSession(result.session)
        if (result.isComplete) {
          router.push(`/interview/${result.session.id}/feedback`)
          return { done: true }
        }
        return { done: false }
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Não foi possível enviar sua resposta.'
        setError(message)
        return { done: false }
      }
    },
    [session, router],
  )

  const handleEnd = useCallback(async () => {
    if (!session) return
    setFinishing(true)
    setError(null)
    try {
      const result = await api.interviews.finish(session.id)
      router.push(`/interview/${result.session.id}/feedback`)
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Não foi possível finalizar a entrevista.'
      setError(message)
      setFinishing(false)
    }
  }, [session, router])

  if (booting) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!session) {
    return (
      <>
        <PreSessionLauncher
          onStart={handleStart}
          starting={starting || showOnboarding}
          error={error}
        />
        {showOnboarding && (
          <OnboardingModal
            onComplete={() => setShowOnboarding(false)}
            onDismiss={() => setShowOnboarding(false)}
          />
        )}
      </>
    )
  }

  return (
    <>
      {error && (
        <Card
          tone="surface"
          className="mx-auto mb-4 max-w-4xl border-danger/40 bg-danger/10 p-4"
        >
          <p className="text-sm text-danger">{error}</p>
        </Card>
      )}
      <InterviewWorkspace
        session={session}
        onSubmit={handleSubmit}
        onEnd={handleEnd}
        endLoading={finishing}
      />
    </>
  )
}

function composeAnswerText(payload: {
  text: string
  code?: { language: string; code: string }
}): string {
  const text = payload.text?.trim() ?? ''
  if (!payload.code) return text
  const fenced = `\n\n\`\`\`${payload.code.language}\n${payload.code.code}\n\`\`\``
  return text ? text + fenced : fenced.trim()
}
