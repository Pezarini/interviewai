'use client'

import * as React from 'react'
import { Download } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type {
  ExportFormat,
  VersionListItem,
} from '@/lib/service/resume-intelligence.types'

interface VersionListProps {
  versions: VersionListItem[]
  /** Chave "{versionId}:{format}" do download em andamento (ou null). */
  downloadingKey: string | null
  onDownload: (version: VersionListItem, format: ExportFormat) => void
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

/**
 * Histórico de versões do currículo (tela 9). A versão mais recente vem
 * primeiro; V1 é sempre o original preservado. DOCX antes de PDF (ajuste nº 7).
 */
export function VersionList({
  versions,
  downloadingKey,
  onDownload,
}: VersionListProps) {
  return (
    <div className="space-y-3">
      {versions.map((version, index) => {
        const isOriginal = version.source === 'ORIGINAL'
        const origin = [version.roleTitle, version.company]
          .filter(Boolean)
          .join(' · ')

        return (
          <Card key={version.id} tone={index === 0 ? 'elevated' : undefined}>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    Versão V{version.versionNumber}
                  </span>
                  <Badge variant={isOriginal ? 'default' : 'success'}>
                    {isOriginal ? 'Original' : 'Fortalecida'}
                  </Badge>
                  {index === 0 && versions.length > 1 && (
                    <Badge variant="primary">Mais recente</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {isOriginal
                    ? 'Currículo enviado por você — preservado sem alterações.'
                    : origin
                      ? `Fortalecida para ${origin}.`
                      : 'Fortalecida a partir das recomendações aceitas.'}{' '}
                  Criada em {dateFormatter.format(new Date(version.createdAt))}.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(['docx', 'pdf'] as const).map((format) => {
                  const key = `${version.id}:${format}`
                  return (
                    <Button
                      key={format}
                      variant="secondary"
                      size="sm"
                      disabled={downloadingKey !== null}
                      onClick={() => onDownload(version, format)}
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      {downloadingKey === key
                        ? 'Gerando…'
                        : `Baixar ${format.toUpperCase()}`}
                    </Button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
