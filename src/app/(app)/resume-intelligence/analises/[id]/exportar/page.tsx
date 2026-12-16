'use client'

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { FileText, MessageSquare } from 'lucide-react'

import { VersionList } from '@/components/resume-intelligence/VersionList'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/service/client'
import type {
  ExportFormat,
  VersionListItem,
} from '@/lib/service/resume-intelligence.types'

export default function ExportPage() {
  const params = useParams<{ id: string }>()
  const analysisId = params?.id

  const [versions, setVersions] = React.useState<VersionListItem[] | null>(null)
  const [opportunityLabel, setOpportunityLabel] = React.useState<string | null>(
    null,
  )
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [downloadingKey, setDownloadingKey] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!analysisId) return

    let cancelled = false
    const load = async () => {
      try {
        const detail = await api.resumeIntelligence.analyses.get(analysisId)
        const list = await api.resumeIntelligence.versions.listByDocument(
          detail.resumeDocument.id,
        )
        if (cancelled) return
        setVersions(list)
        setOpportunityLabel(
          [detail.jobOpportunity.roleTitle, detail.jobOpportunity.company]
            .filter(Boolean)
            .join(' · ') || null,
        )
      } catch (fetchError) {
        if (!cancelled) {
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : 'Não foi possível carregar as versões.',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [analysisId])

  const download = async (version: VersionListItem, format: ExportFormat) => {
    const key = `${version.id}:${format}`
    setDownloadingKey(key)
    setError(null)
    try {
      const { blob, fileName } = await api.resumeIntelligence.versions.export(
        version.id,
        format,
      )
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = fileName
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : 'Não foi possível gerar o arquivo.',
      )
    } finally {
      setDownloadingKey(null)
    }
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
            href={`/resume-intelligence/analises/${analysisId}`}
            className="transition-colors hover:text-foreground"
          >
            Diagnóstico
          </Link>
          <span aria-hidden>›</span>
          <span className="text-foreground">Exportar currículo</span>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Exportar currículo
        </h1>
        <p className="text-sm text-muted-foreground">
          {opportunityLabel
            ? `Histórico de versões do currículo desta candidatura (${opportunityLabel}).`
            : 'Histórico de versões do seu currículo.'}{' '}
          Os arquivos são gerados na hora a partir da versão escolhida — o
          original é sempre preservado.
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
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      ) : !versions || versions.length === 0 ? (
        !error && (
          <EmptyState
            icon={FileText}
            title="Nenhuma versão para exportar"
            description="Aprove uma versão fortalecida na revisão para liberar os downloads — o original também entra no histórico."
            action={
              <Button asChild variant="secondary">
                <Link
                  href={`/resume-intelligence/analises/${analysisId}/fortalecer`}
                >
                  Ir para Fortalecer
                </Link>
              </Button>
            }
          />
        )
      ) : (
        <>
          <VersionList
            versions={versions}
            downloadingKey={downloadingKey}
            onDownload={(version, format) => void download(version, format)}
          />

          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="flex items-start gap-3">
                <MessageSquare
                  className="mt-0.5 h-5 w-5 shrink-0 text-primary-soft"
                  aria-hidden
                />
                <div className="space-y-1">
                  <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                    Próximo passo: entrevista baseada nesta vaga
                    <Badge variant="beta">Em breve</Badge>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Treine com uma entrevista preparada a partir das lacunas
                    desta candidatura — chega na próxima etapa.
                  </p>
                </div>
              </div>
              <Button disabled variant="secondary" size="sm">
                Iniciar entrevista
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
