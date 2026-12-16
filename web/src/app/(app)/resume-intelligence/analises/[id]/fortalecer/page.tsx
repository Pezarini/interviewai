'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowRight, ListChecks } from 'lucide-react'

import {
  EvidenceDisplay,
  RecommendationCard,
} from '@/components/resume-intelligence/RecommendationCard'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/service/client'
import type {
  EvidenceInvestigationResult,
  EvidenceMemoryEntry,
  RecommendationView,
  RiEvidenceType,
  RiRecommendationDecision,
  SubmitEvidenceInput,
} from '@/lib/service/resume-intelligence.types'
import { BRAND } from '@/lib/brand'

export default function StrengthenPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const analysisId = params?.id

  const [recommendations, setRecommendations] = React.useState<
    RecommendationView[] | null
  >(null)
  const [memory, setMemory] = React.useState<EvidenceMemoryEntry[]>([])
  // requirementId → evidenceId que o cobre (reuso sugerido na sessão).
  const [reuseHints, setReuseHints] = React.useState<Map<string, string>>(
    new Map(),
  )
  const [error, setError] = React.useState<string | null>(null)
  const [busyId, setBusyId] = React.useState<string | null>(null)

  const load = React.useCallback(async () => {
    if (!analysisId) return
    const [recs, detail] = await Promise.all([
      api.resumeIntelligence.recommendations.list(analysisId),
      api.resumeIntelligence.analyses.get(analysisId),
    ])
    setRecommendations(recs)
    setMemory(detail.evidenceMemory ?? [])
  }, [analysisId])

  React.useEffect(() => {
    if (!analysisId) return
    let cancelled = false
    load().catch((fetchError: Error) => {
      if (cancelled) return
      setError(fetchError.message || 'Não foi possível carregar as recomendações.')
      setRecommendations([])
    })
    return () => {
      cancelled = true
    }
  }, [analysisId, load])

  const memoryById = React.useMemo(
    () => new Map(memory.map((entry) => [entry.id, entry])),
    [memory],
  )

  const evidenceFor = (
    recommendation: RecommendationView,
  ): EvidenceDisplay | null => {
    if (!recommendation.evidenceId) return null
    const entry = memoryById.get(recommendation.evidenceId)
    if (!entry) return null
    return {
      contextExcerpt: entry.contextExcerpt,
      keywords: entry.entities.keywords,
      evidenceType: entry.evidenceType,
    }
  }

  const reuseFor = (recommendation: RecommendationView) => {
    if (recommendation.evidenceId || !recommendation.requirementId) return null
    const evidenceId = reuseHints.get(recommendation.requirementId)
    if (!evidenceId) return null
    const entry = memoryById.get(evidenceId)
    if (!entry) return null
    return {
      evidenceId,
      evidenceType: entry.evidenceType,
      summary: entry.contextExcerpt,
    }
  }

  const decide = async (
    recommendation: RecommendationView,
    decision: RiRecommendationDecision,
    editedText?: string,
  ) => {
    if (!recommendations) return
    setError(null)
    setBusyId(recommendation.id)

    // Atualização otimista com rollback — o padrão do repo (sem lib de cache).
    const previous = recommendations
    setRecommendations(
      previous.map((item) =>
        item.id === recommendation.id
          ? {
              ...item,
              decision,
              editedText: decision === 'EDITED' ? (editedText ?? null) : null,
            }
          : item,
      ),
    )

    try {
      const updated = await api.resumeIntelligence.recommendations.decide(
        recommendation.id,
        decision === 'EDITED' ? { decision, editedText } : { decision },
      )
      setRecommendations((current) =>
        (current ?? []).map((item) => (item.id === updated.id ? updated : item)),
      )
    } catch (decideError) {
      setRecommendations(previous)
      setError(
        decideError instanceof Error
          ? decideError.message
          : 'Não foi possível salvar sua decisão. Tente novamente.',
      )
    } finally {
      setBusyId(null)
    }
  }

  const submitEvidence = async (
    recommendation: RecommendationView,
    input: SubmitEvidenceInput,
  ): Promise<EvidenceInvestigationResult | null> => {
    setError(null)
    setBusyId(recommendation.id)
    try {
      const result = await api.resumeIntelligence.recommendations.submitEvidence(
        recommendation.id,
        input,
      )
      setRecommendations((current) =>
        (current ?? []).map((item) =>
          item.id === result.recommendation.id ? result.recommendation : item,
        ),
      )
      // Refaz o fetch da memória para exibir evidência/keywords de forma
      // refresh-safe (a fonte da verdade é o backend).
      if (analysisId) {
        const detail = await api.resumeIntelligence.analyses.get(analysisId)
        setMemory(detail.evidenceMemory ?? [])
      }
      // Uma resposta pode cobrir outros requisitos — oferece reuso nos cards.
      if (result.reuseSuggestions.length > 0) {
        setReuseHints((prev) => {
          const next = new Map(prev)
          for (const suggestion of result.reuseSuggestions) {
            next.set(suggestion.requirementId, suggestion.evidenceId)
          }
          return next
        })
      }
      return result
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Não foi possível investigar agora. Tente novamente.',
      )
      return null
    } finally {
      setBusyId(null)
    }
  }

  const clearEvidence = async (recommendation: RecommendationView) => {
    setError(null)
    setBusyId(recommendation.id)
    try {
      const updated =
        await api.resumeIntelligence.recommendations.clearEvidence(recommendation.id)
      setRecommendations((current) =>
        (current ?? []).map((item) => (item.id === updated.id ? updated : item)),
      )
    } catch (clearError) {
      setError(
        clearError instanceof Error
          ? clearError.message
          : 'Não foi possível desfazer a investigação. Tente novamente.',
      )
    } finally {
      setBusyId(null)
    }
  }

  const loading = recommendations === null
  const counts = React.useMemo(() => {
    const list = recommendations ?? []
    return {
      accepted: list.filter((item) => item.decision === 'ACCEPTED').length,
      edited: list.filter((item) => item.decision === 'EDITED').length,
      ignored: list.filter((item) => item.decision === 'IGNORED').length,
      pending: list.filter((item) => item.decision === 'PENDING').length,
    }
  }, [recommendations])

  const canReview = counts.accepted + counts.edited > 0

  return (
    <div className="mx-auto max-w-3xl space-y-8 py-8">
      <header className="space-y-2">
        <nav className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link
            href="/resume-intelligence"
            className="transition-colors hover:text-foreground"
          >
            Resume Intelligence
          </Link>
          <span aria-hidden>›</span>
          <Link
            href={`/resume-intelligence/analises/${analysisId}`}
            className="transition-colors hover:text-foreground"
          >
            Diagnóstico
          </Link>
          <span aria-hidden>›</span>
          <span className="text-foreground">Fortalecer candidatura</span>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Fortalecer candidatura
        </h1>
        <p className="text-sm text-muted-foreground">
          Decida o que entra na versão fortalecida do seu currículo. Onde falta
          evidência, a {BRAND.name} investiga o que você já fez — sem inventar nada. Você
          controla cada mudança: aceite, edite ou ignore.
        </p>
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
          <Skeleton className="h-56 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
      ) : recommendations.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Nenhuma recomendação disponível"
          description="As recomendações aparecem aqui quando o diagnóstico da análise fica pronto."
          action={
            <Button asChild variant="secondary">
              <Link href={`/resume-intelligence/analises/${analysisId}`}>
                Voltar ao diagnóstico
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {recommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation.id}
                recommendation={recommendation}
                busy={busyId === recommendation.id}
                evidence={evidenceFor(recommendation)}
                reuse={reuseFor(recommendation)}
                onDecide={(decision, editedText) =>
                  decide(recommendation, decision, editedText)
                }
                onSubmitEvidence={(input) => submitEvidence(recommendation, input)}
                onClearEvidence={() => clearEvidence(recommendation)}
              />
            ))}
          </div>

          {/* Barra de resumo — sempre visível ao fim da lista. */}
          <Card tone="elevated" className="sticky bottom-4">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">
                  {counts.accepted} aceita{counts.accepted === 1 ? '' : 's'}
                </span>
                {' · '}
                {counts.edited} editada{counts.edited === 1 ? '' : 's'}
                {' · '}
                {counts.ignored} ignorada{counts.ignored === 1 ? '' : 's'}
                {counts.pending > 0 && (
                  <span className="text-subtle-foreground">
                    {' '}
                    · {counts.pending} sem decisão
                  </span>
                )}
              </p>
              <Button
                onClick={() =>
                  router.push(`/resume-intelligence/analises/${analysisId}/revisao`)
                }
                disabled={!canReview}
                title={
                  canReview
                    ? undefined
                    : 'Aceite ou edite pelo menos uma recomendação para revisar'
                }
              >
                Revisar mudanças
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
