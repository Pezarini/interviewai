'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { format } from 'date-fns'
import { Inbox } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { ScoreRing } from '@/components/atoms/score-ring'
import { InterviewSession, InterviewType, api } from '@/lib/service/client'
import { BRAND } from '@/lib/brand'

const interviewTypeLabel: Record<InterviewType, string> = {
  BEHAVIORAL: 'Comportamental',
  TECHNICAL: 'Técnica',
  CULTURAL: 'Cultural',
}

export default function HistoryPage() {
  const router = useRouter()
  const [interviews, setInterviews] = useState<InterviewSession[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void loadInterviews()
  }, [])

  const loadInterviews = async () => {
    try {
      const data = await api.interviews.list()
      setInterviews(data || [])
    } catch (error) {
      console.error('Error loading interviews:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          Linha do tempo
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          A memória que a {BRAND.name} construiu sobre você — entrevista a entrevista.
        </p>
      </header>

      {interviews.length === 0 ? (
        <Card tone="surface" className="p-8">
          <EmptyState
            icon={Inbox}
            title="Nenhuma entrevista por aqui ainda"
            description="Comece sua primeira entrevista para dar início à sua linha do tempo."
            action={
              <Button asChild>
                <Link href="/interview">Iniciar entrevista</Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {interviews.map((interview) => {
            const completed = interview.status === 'COMPLETED'
            const score = interview.feedback?.overallScore
            const hasAvailableScore =
              interview.feedback?.scoreStatus !== 'INSUFFICIENT_EVIDENCE' &&
              typeof score === 'number'
            return (
              <Card
                key={interview.id}
                tone="surface"
                className="p-5 flex flex-col gap-4 transition-colors hover:border-border-strong"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      Entrevista{' '}
                      <span className="text-muted-foreground font-normal">
                        #{interview.id.slice(0, 8)}
                      </span>
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(interview.createdAt), "dd/MM/yyyy 'às' HH:mm")}
                    </p>
                  </div>
                  <Badge variant={completed ? 'success' : 'warning'}>
                    {completed ? 'Concluída' : 'Em andamento'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="text-xs text-muted-foreground space-y-0.5">
                    <p>
                      {interviewTypeLabel[interview.interviewType]} ·{' '}
                      {interview.turns.length} pergunta
                      {interview.turns.length === 1 ? '' : 's'}
                    </p>
                    {interview.feedback && (
                      <p className="text-foreground font-medium">
                        {hasAvailableScore
                          ? `Sinal: ${score}/100`
                          : 'Evidência insuficiente'}
                      </p>
                    )}
                  </div>
                  {hasAvailableScore && (
                    <ScoreRing
                      value={score}
                      size="sm"
                      animated={false}
                    />
                  )}
                </div>

                {interview.feedback ? (
                  <div className="pt-3 border-t border-border space-y-3">
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                      {interview.feedback.headline}
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        router.push(`/interview/${interview.id}/feedback`)
                      }
                    >
                      Ver feedback completo
                    </Button>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-border text-xs text-muted-foreground">
                    Entrevista ainda sem feedback final — retome quando quiser.
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
