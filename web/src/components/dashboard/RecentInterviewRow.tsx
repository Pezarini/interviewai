'use client'

import Link from 'next/link'
import { formatDistanceToNow, isToday, isYesterday } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  CheckCircle2,
  Circle,
  Code2,
  Compass,
  PlayCircle,
  Users,
  type LucideIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScoreRing } from '@/components/atoms/score-ring'
import { cn } from '@/lib/utils'
import type { InterviewSession, InterviewType } from '@/lib/service/client'

const typeMeta: Record<InterviewType, { label: string; icon: LucideIcon }> = {
  BEHAVIORAL: { label: 'Comportamental', icon: Users },
  TECHNICAL: { label: 'Técnica', icon: Code2 },
  CULTURAL: { label: 'Cultural', icon: Compass },
}

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (isToday(date)) {
    return `Hoje, ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
  }
  if (isYesterday(date)) {
    return `Ontem, ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
  }
  return formatDistanceToNow(date, { addSuffix: true, locale: ptBR })
}

interface RecentInterviewRowProps {
  session: InterviewSession
}

export function RecentInterviewRow({ session }: RecentInterviewRowProps) {
  const meta = typeMeta[session.interviewType]
  const Icon = meta.icon
  const completed = session.status === 'COMPLETED'
  const score = session.feedback?.overallScore
  const hasAvailableScore =
    session.feedback?.scoreStatus !== 'INSUFFICIENT_EVIDENCE' &&
    typeof score === 'number'
  const date = session.completedAt ?? session.lastActivityAt ?? session.startedAt

  return (
    <div
      className={cn(
        'group flex items-center gap-2 sm:gap-4 rounded-xl border border-transparent px-3 py-3 transition-colors',
        'hover:bg-elevated/60 hover:border-border'
      )}
    >
      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
        <span
          className={cn(
            'inline-flex h-7 w-7 items-center justify-center rounded-full',
            completed ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'
          )}
          aria-hidden
        >
          {completed ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <Circle className="h-4 w-4" />
          )}
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-elevated text-muted-foreground">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <p className="text-sm font-medium text-foreground truncate min-w-0">
            {meta.label}
          </p>
          <Badge variant="default" className="shrink-0 text-[10px] py-0">
            {session.progress.answeredTurns}/{session.progress.totalTurns}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          {formatDate(date)}
          {!completed && ' · Em andamento'}
        </p>
      </div>

      <div className="shrink-0 flex flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-3">
        {hasAvailableScore ? (
          <ScoreRing value={score} size="sm" animated={false} />
        ) : (
          <span className="hidden sm:inline-flex h-[72px] w-[72px] items-center justify-center rounded-full border border-dashed border-border px-2 text-center text-[10px] leading-tight text-muted-foreground">
            {session.feedback ? 'Sem feedback' : '—'}
          </span>
        )}
        {completed ? (
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/interview/${session.id}/feedback`}>
              <span className="sm:hidden">Feedback</span>
              <span className="hidden sm:inline">Ver feedback</span>
            </Link>
          </Button>
        ) : (
          <Button variant="ghost" size="sm" asChild>
            <Link href="/interview">
              <PlayCircle className="h-4 w-4" aria-hidden />
              <span className="sm:hidden">Retomar</span>
              <span className="hidden sm:inline">Continuar</span>
            </Link>
          </Button>
        )}
      </div>
    </div>
  )
}
