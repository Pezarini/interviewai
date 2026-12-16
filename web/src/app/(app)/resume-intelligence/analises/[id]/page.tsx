'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

import { AnalysisProgress } from '@/components/resume-intelligence/AnalysisProgress'
import { DiagnosisView } from '@/components/resume-intelligence/DiagnosisView'
import {
  buildDiagnosisViewModel,
  type DiagnosisViewModel,
} from '@/components/resume-intelligence/diagnosis-view-model'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/service/client'
import { useAnalysisStatus } from '@/hooks/use-analysis-status'
import { BRAND } from '@/lib/brand'

export default function AnalysisPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const analysisId = params?.id
  const { view, loading, error, retrying, retry } = useAnalysisStatus(analysisId)

  const [diagnosisModel, setDiagnosisModel] =
    React.useState<DiagnosisViewModel | null>(null)
  const [diagnosisError, setDiagnosisError] = React.useState<string | null>(null)

  const isReady = view?.status === 'READY'

  // Quando o pipeline termina, carrega o diagnóstico completo (tela 6).
  React.useEffect(() => {
    if (!isReady || !analysisId || diagnosisModel) return

    let cancelled = false
    api.resumeIntelligence.analyses
      .get(analysisId)
      .then((detail) => {
        if (!cancelled) setDiagnosisModel(buildDiagnosisViewModel(detail))
      })
      .catch((fetchError: Error) => {
        if (!cancelled) {
          setDiagnosisError(
            fetchError.message || 'Não foi possível carregar o diagnóstico.',
          )
        }
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, analysisId])

  const showDiagnosis = isReady && diagnosisModel

  return (
    <div
      className={
        showDiagnosis
          ? 'mx-auto max-w-5xl space-y-8 py-8'
          : 'mx-auto max-w-3xl space-y-8 py-8'
      }
    >
      <header className="space-y-2">
        <nav className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link
            href="/resume-intelligence"
            className="transition-colors hover:text-foreground"
          >
            Resume Intelligence
          </Link>
          <span aria-hidden>›</span>
          <span className="text-foreground">
            {showDiagnosis ? 'Diagnóstico da candidatura' : 'Análise em progresso'}
          </span>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {showDiagnosis ? 'Diagnóstico da candidatura' : 'Análise em progresso'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {showDiagnosis
            ? 'Aqui está um resumo da sua força atual e dos principais pontos de evolução.'
            : `A ${BRAND.name} está cruzando as informações da vaga e do seu currículo para gerar um diagnóstico completo da sua candidatura.`}
        </p>
      </header>

      {loading && (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
      )}

      {!loading && error && !view && (
        <p
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          Não encontramos esta análise. Volte para o{' '}
          <Link href="/resume-intelligence" className="underline">
            Resume Intelligence
          </Link>{' '}
          e tente novamente.
        </p>
      )}

      {!loading && view && !showDiagnosis && (
        <>
          {(error || diagnosisError) && (
            <p
              role="alert"
              className="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning"
            >
              {error || diagnosisError}
            </p>
          )}
          {isReady && !diagnosisError ? (
            <div className="space-y-3">
              <Skeleton className="h-40 w-full rounded-2xl" />
              <Skeleton className="h-64 w-full rounded-2xl" />
            </div>
          ) : (
            <AnalysisProgress
              view={view}
              retrying={retrying}
              onRetry={() => void retry()}
            />
          )}
        </>
      )}

      {showDiagnosis && (
        <DiagnosisView
          model={diagnosisModel}
          onStrengthen={() =>
            router.push(`/resume-intelligence/analises/${analysisId}/fortalecer`)
          }
        />
      )}
    </div>
  )
}
