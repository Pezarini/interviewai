'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { BadgeCheck, FileDiff, Info } from 'lucide-react'

import { ReviewChangeBlock } from '@/components/resume-intelligence/ReviewChangeBlock'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/service/client'
import type {
  RewriteView,
  VersionSummary,
} from '@/lib/service/resume-intelligence.types'

export default function ReviewPage() {
  const params = useParams<{ id: string }>()
  const analysisId = params?.id

  const [rewrite, setRewrite] = React.useState<RewriteView | null>(null)
  const [excluded, setExcluded] = React.useState<Set<string>>(new Set())
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [busy, setBusy] = React.useState(false)
  const [approving, setApproving] = React.useState(false)
  const [version, setVersion] = React.useState<VersionSummary | null>(null)

  const loadRewrite = React.useCallback(async () => {
    if (!analysisId) return
    setError(null)
    try {
      // POST idempotente por hash das decisões — só recomputa se algo mudou.
      const view = await api.resumeIntelligence.rewrite.run(analysisId)
      setRewrite(view)
      // Exclusões só fazem sentido para mudanças que ainda existem.
      setExcluded((current) => {
        const validIds = new Set(view.changes.map((c) => c.recommendationId))
        return new Set([...current].filter((id) => validIds.has(id)))
      })
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : 'Não foi possível gerar a revisão.',
      )
    } finally {
      setLoading(false)
    }
  }, [analysisId])

  React.useEffect(() => {
    void loadRewrite()
  }, [loadRewrite])

  const toggle = (recommendationId: string) => {
    setExcluded((current) => {
      const next = new Set(current)
      if (next.has(recommendationId)) next.delete(recommendationId)
      else next.add(recommendationId)
      return next
    })
  }

  const editChange = async (recommendationId: string, editedText: string) => {
    setBusy(true)
    setError(null)
    try {
      await api.resumeIntelligence.recommendations.decide(recommendationId, {
        decision: 'EDITED',
        editedText,
      })
      await loadRewrite()
    } catch (editError) {
      setError(
        editError instanceof Error
          ? editError.message
          : 'Não foi possível salvar sua edição.',
      )
    } finally {
      setBusy(false)
    }
  }

  const includedIds = React.useMemo(
    () =>
      (rewrite?.changes ?? [])
        .map((change) => change.recommendationId)
        .filter((id) => !excluded.has(id)),
    [rewrite, excluded],
  )

  const approve = async () => {
    if (!analysisId || includedIds.length === 0) return
    setApproving(true)
    setError(null)
    try {
      const created = await api.resumeIntelligence.versions.create(
        analysisId,
        includedIds,
      )
      setVersion(created)
    } catch (approveError) {
      setError(
        approveError instanceof Error
          ? approveError.message
          : 'Não foi possível aprovar a versão.',
      )
    } finally {
      setApproving(false)
    }
  }

  // Estado de sucesso: versão criada — próximo passo é exportar (tela 9).
  if (version) {
    return (
      <div className="mx-auto max-w-3xl space-y-8 py-8">
        <EmptyState
          icon={BadgeCheck}
          title={`Versão V${version.versionNumber} do seu currículo criada`}
          description={`${version.appliedRecommendationIds.length} mudança${
            version.appliedRecommendationIds.length === 1 ? '' : 's'
          } aplicada${
            version.appliedRecommendationIds.length === 1 ? '' : 's'
          } sobre o currículo original — a versão anterior foi preservada no histórico. Baixe a nova versão em DOCX ou PDF quando quiser.`}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild variant="secondary">
                <Link href={`/resume-intelligence/analises/${analysisId}`}>
                  Voltar ao diagnóstico
                </Link>
              </Button>
              <Button asChild>
                <Link
                  href={`/resume-intelligence/analises/${analysisId}/exportar`}
                >
                  Exportar currículo
                </Link>
              </Button>
            </div>
          }
        />
      </div>
    )
  }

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
            href={`/resume-intelligence/analises/${analysisId}/fortalecer`}
            className="transition-colors hover:text-foreground"
          >
            Fortalecer
          </Link>
          <span aria-hidden>›</span>
          <span className="text-foreground">Revisar mudanças</span>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Revisar mudanças
        </h1>
        <p className="text-sm text-muted-foreground">
          Compare o antes e depois de cada mudança sobre o seu currículo original.
          Você ainda pode editar, deixar mudanças de fora ou voltar atrás — nada é
          definitivo até você aprovar a versão.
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
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      ) : !rewrite || rewrite.changes.length === 0 ? (
        !error && (
          <EmptyState
            icon={FileDiff}
            title="Nenhuma mudança para revisar"
            description="Aceite ou edite recomendações na etapa anterior para gerar a versão fortalecida."
            action={
              <Button asChild variant="secondary">
                <Link href={`/resume-intelligence/analises/${analysisId}/fortalecer`}>
                  Voltar para Fortalecer
                </Link>
              </Button>
            }
          />
        )
      ) : (
        <>
          <div className="space-y-4">
            {rewrite.changes.map((change) => (
              <ReviewChangeBlock
                key={change.recommendationId}
                change={change}
                included={!excluded.has(change.recommendationId)}
                busy={busy}
                onToggle={() => toggle(change.recommendationId)}
                onEdit={(editedText) =>
                  editChange(change.recommendationId, editedText)
                }
              />
            ))}
          </div>

          {rewrite.skipped.length > 0 && (
            <p className="flex items-center gap-2 text-xs text-subtle-foreground">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {rewrite.skipped.length} recomendação
              {rewrite.skipped.length === 1 ? '' : 'ões'} não pôde
              {rewrite.skipped.length === 1 ? '' : 'ram'} ser aplicada
              {rewrite.skipped.length === 1 ? '' : 's'} porque o trecho de destino
              não foi localizado no currículo.
            </p>
          )}

          <Card tone="elevated" className="sticky bottom-4">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">
                  {includedIds.length} de {rewrite.changes.length}
                </span>{' '}
                mudança{rewrite.changes.length === 1 ? '' : 's'} entrará
                {includedIds.length === 1 ? '' : 'ão'} na nova versão. O original é
                sempre preservado.
              </p>
              <Button
                onClick={() => void approve()}
                disabled={approving || busy || includedIds.length === 0}
                title={
                  includedIds.length === 0
                    ? 'Inclua pelo menos uma mudança para aprovar'
                    : undefined
                }
              >
                {approving ? 'Aprovando…' : 'Aprovar versão fortalecida'}
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
