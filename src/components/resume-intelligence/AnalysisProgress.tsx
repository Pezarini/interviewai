'use client'

import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type {
  AnalysisStatusView,
  RiStage,
  RiStageStatus,
} from '@/lib/service/resume-intelligence.types'

const STAGE_LABELS: Partial<Record<RiStage, { title: string; description: string }>> = {
  JOB_EXTRACTION: {
    title: 'Lendo a oportunidade',
    description: 'Compreendendo a descrição e os requisitos da vaga.',
  },
  RESUME_EXTRACTION: {
    title: 'Extraindo informações do currículo',
    description: 'Identificando suas experiências, competências e conquistas.',
  },
  EVIDENCE_MATCHING: {
    title: 'Cruzando evidências',
    description: 'Comparando os requisitos da vaga com as evidências do currículo.',
  },
  GAP_DETECTION: {
    title: 'Identificando lacunas e riscos',
    description: 'Analisando evidências ausentes e possíveis pontos de atenção.',
  },
  RECOMMENDATION: {
    title: 'Preparando diagnóstico',
    description: 'Organizando insights e recomendações personalizadas para você.',
  },
}

const STAGE_STATUS_LABELS: Record<RiStageStatus, string> = {
  PENDING: 'Pendente',
  RUNNING: 'Em andamento',
  COMPLETED: 'Concluído',
  FAILED: 'Falhou',
}

function StageIcon({ status }: { status: RiStageStatus }) {
  switch (status) {
    case 'COMPLETED':
      return <CheckCircle2 className="h-5 w-5 text-success" aria-hidden />
    case 'RUNNING':
      return <Loader2 className="h-5 w-5 animate-spin text-primary-soft" aria-hidden />
    case 'FAILED':
      return <AlertTriangle className="h-5 w-5 text-danger" aria-hidden />
    default:
      return <Circle className="h-5 w-5 text-subtle-foreground" aria-hidden />
  }
}

interface AnalysisProgressProps {
  view: AnalysisStatusView
  retrying: boolean
  onRetry: () => void
}

export function AnalysisProgress({ view, retrying, onRetry }: AnalysisProgressProps) {
  const failed = view.status === 'FAILED'
  const needsRetry = failed || view.stalled

  return (
    <div className="space-y-6">
      <Card tone="surface">
        <CardContent className="pt-6">
          <ol className="space-y-5">
            {view.stages.map(({ stage, status }, index) => {
              const label = STAGE_LABELS[stage]
              if (!label) return null
              return (
                <li key={stage} className="flex items-start gap-3">
                  <StageIcon status={status} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-foreground">
                        {index + 1}. {label.title}
                      </p>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {STAGE_STATUS_LABELS[status]}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{label.description}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </CardContent>
      </Card>

      {needsRetry ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3"
        >
          <p className="text-sm text-danger">
            {failed
              ? 'A análise falhou em uma das etapas. Você pode tentar novamente — as etapas já concluídas são reaproveitadas.'
              : 'A análise parece ter parado de progredir. Tente novamente para retomar de onde parou.'}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            disabled={retrying}
          >
            <RefreshCw
              className={retrying ? 'mr-2 h-4 w-4 animate-spin' : 'mr-2 h-4 w-4'}
              aria-hidden
            />
            {retrying ? 'Reprocessando…' : 'Tentar novamente'}
          </Button>
        </div>
      ) : view.status === 'READY' ? (
        <p className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
          Diagnóstico pronto. A visualização completa chega na próxima etapa.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Você pode sair desta página — a análise continua no servidor e fica
          acessível pelo Resume Intelligence.
        </p>
      )}
    </div>
  )
}
