'use client'

import { CheckCircle2, FileText, GitBranch, Globe, Users } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { ResumeDocumentSummary } from '@/lib/service/resume-intelligence.types'
import { ComingSoonSourceCard } from './ComingSoonSourceCard'
import { ResumeDropzone } from './ResumeDropzone'
import type { NovaAnaliseState } from './use-nova-analise-flow'
import { BRAND } from '@/lib/brand'

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function DocumentRow({
  document,
  selected,
  onSelect,
}: {
  document: ResumeDocumentSummary
  selected: boolean
  onSelect: () => void
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-2xl border p-4 transition-colors',
        selected
          ? 'border-primary/60 bg-primary/5'
          : 'border-border bg-surface hover:border-border-strong',
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-elevated text-muted-foreground">
          <FileText className="h-4.5 w-4.5" aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {document.fileName}
          </p>
          <p className="text-xs text-muted-foreground">
            Enviado em{' '}
            {format(new Date(document.createdAt), "dd/MM/yyyy", { locale: ptBR })} ·{' '}
            {formatSize(document.sizeBytes)}
          </p>
        </div>
      </div>

      {selected ? (
        <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary-soft">
          <CheckCircle2 className="h-4 w-4" aria-hidden />
          Selecionado
        </span>
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={onSelect}>
          Usar este currículo
        </Button>
      )}
    </div>
  )
}

interface StepResumeProps {
  state: NovaAnaliseState
  onFile: (file: File) => void
  onInvalidFile: (reason: string) => void
  onSelectDocument: (id: string) => void
}

export function StepResume({
  state,
  onFile,
  onInvalidFile,
  onSelectDocument,
}: StepResumeProps) {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-foreground">1. Envie seu currículo</h2>
        <p className="text-sm text-muted-foreground">
          A {BRAND.name} extrai suas experiências, competências e conquistas para comparar
          com os requisitos da vaga.
        </p>
      </div>

      <ResumeDropzone
        uploading={state.uploading}
        onFile={onFile}
        onInvalidFile={onInvalidFile}
      />

      <div className="space-y-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground">
            Currículos enviados anteriormente
          </h3>
          <p className="text-xs text-muted-foreground">
            Use um currículo já enviado em análises anteriores.
          </p>
        </div>

        {state.documentsLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-[74px] w-full rounded-2xl" />
            <Skeleton className="h-[74px] w-full rounded-2xl" />
          </div>
        ) : state.documents.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-surface/40 px-4 py-6 text-center text-sm text-muted-foreground">
            Nenhum currículo enviado ainda — envie o primeiro acima.
          </p>
        ) : (
          <div className="space-y-2">
            {state.documents.map((document) => (
              <DocumentRow
                key={document.id}
                document={document}
                selected={state.selectedDocumentId === document.id}
                onSelect={() => onSelectDocument(document.id)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Outras fontes</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <ComingSoonSourceCard
            icon={Users}
            label="LinkedIn"
            description="Seu perfil público vai alimentar a mesma leitura."
          />
          <ComingSoonSourceCard
            icon={GitBranch}
            label="GitHub"
            description="Seus repositórios como evidência técnica."
          />
          <ComingSoonSourceCard
            icon={Globe}
            label="Portfólio"
            description="Projetos e cases complementando o currículo."
          />
        </div>
      </div>
    </div>
  )
}
