'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { FileQuestion, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { FeedbackDebriefView } from '@/components/feedback-debrief/FeedbackDebriefView'
import { EvolutionReveal } from '@/components/feedback-debrief/EvolutionReveal'
import { checkAuth } from '@/lib/auth-helpers'
import { api, InterviewSession } from '@/lib/service/client'
import { deriveSessionEvolution } from '@/lib/analytics/derive-readiness'
import { BRAND } from '@/lib/brand'

type Phase = 'analyzing' | 'ready' | 'notfound' | 'error'

const ANALYZING_MIN_MS = 1700

export default function FeedbackPage() {
  const router = useRouter()
  const params = useParams()
  const sessionId = Array.isArray(params.id) ? params.id[0] : params.id

  const [phase, setPhase] = useState<Phase>('analyzing')
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [allSessions, setAllSessions] = useState<InterviewSession[]>([])

  useEffect(() => {
    if (!checkAuth()) {
      router.push('/auth/signin')
      return
    }
    if (!sessionId) {
      setPhase('error')
      return
    }

    const startedAt = Date.now()

    Promise.all([
      api.interviews.get(sessionId),
      api.interviews.list().catch(() => [] as InterviewSession[]),
    ])
      .then(([loadedSession, list]) => {
        const report = loadedSession.feedback
        const wait = Math.max(0, ANALYZING_MIN_MS - (Date.now() - startedAt))
        window.setTimeout(() => {
          if (!report) {
            setPhase('notfound')
          } else {
            setSession(loadedSession)
            setAllSessions(list ?? [])
            setPhase('ready')
          }
        }, wait)
      })
      .catch((err) => {
        console.error('Error loading feedback:', err)
        setPhase('error')
      })
  }, [router, sessionId])

  if (phase === 'analyzing') {
    return (
      <div className="flex min-h-[62vh] items-center justify-center">
        <div className="flex max-w-sm flex-col items-center gap-5 text-center">
          <motion.div
            className="flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary-soft"
            animate={{ opacity: [0.65, 1, 0.65], scale: [1, 1.03, 1] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Sparkles className="h-7 w-7" aria-hidden />
          </motion.div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">
              A {BRAND.name} está lendo sua entrevista
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Consolidando sinais técnicos, leitura de senioridade e próximos passos.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'notfound' || phase === 'error' || !session) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card tone="surface" className="p-8">
          <EmptyState
            icon={FileQuestion}
            title={
              phase === 'notfound'
                ? 'Esta entrevista ainda não tem feedback final'
                : 'Não foi possível carregar o feedback'
            }
            description={
              phase === 'notfound'
                ? 'Finalize a entrevista para receber o feedback consolidado.'
                : 'Tente novamente em instantes ou volte para a linha do tempo.'
            }
            action={
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button asChild>
                  <Link href="/history">Ver linha do tempo</Link>
                </Button>
                <Button variant="secondary" asChild>
                  <Link href="/interview">Nova entrevista</Link>
                </Button>
              </div>
            }
          />
        </Card>
      </div>
    )
  }

  const evolution = deriveSessionEvolution(session, allSessions)

  return (
    <div className="space-y-6">
      <FeedbackDebriefView session={session} />
      <EvolutionReveal evolution={evolution} />
    </div>
  )
}
