'use client'

import * as React from 'react'
import Link from 'next/link'
import { ChevronRight, FileSearch, Plus } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/service/client'
import type {
  AnalysisSummary,
  RiAnalysisStatus,
} from '@/lib/service/resume-intelligence.types'
import { BRAND } from '@/lib/brand'

const STATUS_BADGES: Record<
  RiAnalysisStatus,
  { label: string; variant: 'success' | 'warning' | 'danger' | 'primary' }
> = {
  PENDING: { label: 'Em análise', variant: 'primary' },
  RUNNING: { label: 'Em análise', variant: 'primary' },
  READY: { label: 'Diagnóstico pronto', variant: 'success' },
  FAILED: { label: 'Falhou', variant: 'danger' },
}

function AnalysisCard({ analysis }: { analysis: AnalysisSummary }) {
  const badge = STATUS_BADGES[analysis.status]

  return (
    <Link href={`/resume-intelligence/analises/${analysis.id}`} className="block">
      <Card
        tone="surface"
        className="transition-colors hover:border-border-strong"
      >
        <CardContent className="flex items-center justify-between gap-4 py-4">
          <div className="min-w-0 space-y-1">
            <p className="truncate text-sm font-medium text-foreground">
              {analysis.roleTitle ?? 'Vaga analisada'}
              {analysis.company ? (
                <span className="text-muted-foreground"> · {analysis.company}</span>
              ) : null}
            </p>
            <p className="text-xs text-muted-foreground">
              Criada em{' '}
              {format(new Date(analysis.createdAt), 'dd/MM/yyyy', { locale: ptBR })}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {analysis.status === 'READY' && analysis.fitLabel && (
              <Badge variant="tag">Força geral: {analysis.fitLabel}</Badge>
            )}
            <Badge variant={badge.variant}>{badge.label}</Badge>
            <ChevronRight className="h-4 w-4 text-subtle-foreground" aria-hidden />
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

export default function ResumeIntelligencePage() {
  const [analyses, setAnalyses] = React.useState<AnalysisSummary[] | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    api.resumeIntelligence.analyses
      .list()
      .then((data) => {
        if (!cancelled) setAnalyses(data)
      })
      .catch((fetchError: Error) => {
        if (!cancelled) {
          setError(fetchError.message || 'Não foi possível carregar suas análises.')
          setAnalyses([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  const loading = analyses === null

  return (
    <div className="mx-auto max-w-4xl space-y-8 py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Otimizar currículo
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Analise uma candidatura antes de enviá-la. A {BRAND.name} compara sua experiência
            com os requisitos da vaga e mostra como fortalecer sua candidatura antes da
            entrevista.
          </p>
        </div>
        <Button asChild>
          <Link href="/resume-intelligence/nova">
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Nova análise
          </Link>
        </Button>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-[76px] w-full rounded-2xl" />
          <Skeleton className="h-[76px] w-full rounded-2xl" />
          <Skeleton className="h-[76px] w-full rounded-2xl" />
        </div>
      ) : analyses.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title="Nenhuma análise ainda"
          description="Cole a descrição de uma vaga e envie seu currículo para receber o diagnóstico completo da sua candidatura."
          action={
            <Button asChild variant="secondary">
              <Link href="/resume-intelligence/nova">Começar primeira análise</Link>
            </Button>
          }
        />
      ) : (
        <section className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Suas candidaturas
            </h2>
            <p className="text-xs text-muted-foreground">
              Continue de onde parou ou inicie uma nova análise.
            </p>
          </div>
          {analyses.map((analysis) => (
            <AnalysisCard key={analysis.id} analysis={analysis} />
          ))}
        </section>
      )}
    </div>
  )
}
