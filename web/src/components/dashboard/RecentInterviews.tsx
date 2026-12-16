'use client'

import Link from 'next/link'
import { Inbox } from 'lucide-react'

import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Stagger, StaggerItem } from '@/components/motion/stagger'
import { cn } from '@/lib/utils'
import type { InterviewSession } from '@/lib/service/client'
import { SectionHeader } from './SectionHeader'
import { RecentInterviewRow } from './RecentInterviewRow'

interface RecentInterviewsProps {
  sessions: InterviewSession[]
  className?: string
}

export function RecentInterviews({ sessions, className }: RecentInterviewsProps) {
  return (
    <Card tone="surface" className={cn('p-5 sm:p-6 space-y-4', className)}>
      <SectionHeader
        title="Entrevistas recentes"
        action={
          sessions.length > 0 && (
            <Button variant="secondary" size="sm" asChild>
              <Link href="/history">Ver todas</Link>
            </Button>
          )
        }
      />

      {sessions.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Sua primeira entrevista te espera"
          description="A primeira entrevista inicia sua leitura — o resto continua a partir dela."
          action={
            <Button asChild>
              <Link href="/interview">Iniciar entrevista</Link>
            </Button>
          }
        />
      ) : (
        <Stagger className="-mx-1 divide-y divide-border/60">
          {sessions.map((s) => (
            <StaggerItem key={s.id}>
              <RecentInterviewRow session={s} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </Card>
  )
}
