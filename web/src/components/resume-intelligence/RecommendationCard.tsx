'use client'

import * as React from 'react'
import { Check, Pencil, RefreshCw, RotateCcw, Trash2, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/Textarea'
import type {
  EvidenceInvestigationResult,
  RecommendationView,
  RiEvidenceType,
  RiRecommendationDecision,
  RiTargetSection,
  SubmitEvidenceInput,
} from '@/lib/service/resume-intelligence.types'
import { EvidenceInvestigationBlock } from './EvidenceInvestigationBlock'

const CATEGORY_LABELS: Record<RecommendationView['category'], string> = {
  missing_skill: 'Habilidade ausente',
  weak_evidence: 'Evidência fraca',
  unquantified: 'Sem quantificação',
  terminology: 'Terminologia',
  summary_alignment: 'Alinhamento do resumo',
}

const SECTION_LABELS: Record<RiTargetSection, string> = {
  summary: 'Resumo',
  skills: 'Habilidades',
  experience: 'Experiência',
  projects: 'Projetos',
}

const DECISION_BADGES: Partial<
  Record<
    RiRecommendationDecision,
    { label: string; variant: 'success' | 'primary' | 'default' }
  >
> = {
  ACCEPTED: { label: 'Aceita', variant: 'success' },
  EDITED: { label: 'Editada por você', variant: 'primary' },
  IGNORED: { label: 'Ignorada', variant: 'default' },
}

export interface EvidenceDisplay {
  contextExcerpt: string
  keywords: string[]
  evidenceType: RiEvidenceType
}

function QuoteBlock({ label, text }: { label: string; text: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-subtle-foreground">
        {label}
      </p>
      <p className="rounded-lg border border-border bg-elevated/60 px-3 py-2 text-xs italic text-muted-foreground">
        “{text}”
      </p>
    </div>
  )
}

export function RecommendationCard({
  recommendation,
  busy,
  evidence,
  reuse,
  onDecide,
  onSubmitEvidence,
  onClearEvidence,
}: {
  recommendation: RecommendationView
  busy: boolean
  /** Evidência descoberta (memória) — presente quando evidenceId != null. */
  evidence?: EvidenceDisplay | null
  /** Evidência já contada que cobre este requisito (reuso). */
  reuse?: { evidenceId: string; evidenceType: RiEvidenceType; summary: string } | null
  onDecide: (
    decision: RiRecommendationDecision,
    editedText?: string,
  ) => void | Promise<void>
  onSubmitEvidence: (
    input: SubmitEvidenceInput,
  ) => Promise<EvidenceInvestigationResult | null>
  onClearEvidence: () => void | Promise<void>
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState('')

  const decided = recommendation.decision !== 'PENDING'
  const ignored = recommendation.decision === 'IGNORED'
  const decisionBadge = DECISION_BADGES[recommendation.decision]

  const hasResumeEvidence =
    recommendation.evidenceFound && !!recommendation.resumeExcerpt
  const investigated = !recommendation.evidenceFound && !!recommendation.evidenceId
  const needsInvestigation =
    !recommendation.evidenceFound && !recommendation.evidenceId

  const appliedText =
    recommendation.decision === 'EDITED' && recommendation.editedText
      ? recommendation.editedText
      : recommendation.suggestedText

  const startEditing = () => {
    setDraft(recommendation.editedText ?? recommendation.suggestedText)
    setEditing(true)
  }

  const saveEdit = () => {
    if (draft.trim().length < 10) return
    setEditing(false)
    void onDecide('EDITED', draft)
  }

  // "Pedir alternativa": re-roda só a geração sobre a mesma evidência.
  const askAlternative = () => {
    if (!recommendation.evidenceId || !evidence) return
    void onSubmitEvidence({
      evidenceType: evidence.evidenceType,
      reuseEvidenceId: recommendation.evidenceId,
      regenerate: true,
    })
  }

  return (
    <Card tone="surface" className={ignored ? 'opacity-70' : undefined}>
      <CardContent className="space-y-4 pt-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="tag">{CATEGORY_LABELS[recommendation.category]}</Badge>
          <Badge variant={recommendation.impact === 'alto' ? 'warning' : 'default'}>
            Impacto {recommendation.impact}
          </Badge>
          {decisionBadge && (
            <Badge variant={decisionBadge.variant}>{decisionBadge.label}</Badge>
          )}
        </div>

        <p className="text-sm font-medium text-foreground">
          {recommendation.problem}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <QuoteBlock label="Onde aparece na vaga" text={recommendation.jobExcerpt} />
          {hasResumeEvidence ? (
            <QuoteBlock
              label="Como aparece hoje no seu currículo"
              text={recommendation.resumeExcerpt as string}
            />
          ) : investigated && evidence ? (
            <QuoteBlock
              label="Evidência que você contou"
              text={evidence.contextExcerpt}
            />
          ) : (
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wide text-subtle-foreground">
                Como aparece hoje no seu currículo
              </p>
              <p className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
                Não encontramos evidência disso no seu currículo.
              </p>
            </div>
          )}
        </div>

        {/* Modo INVESTIGAR: sem evidência ainda. */}
        {needsInvestigation && !ignored ? (
          <div className="space-y-2">
            <EvidenceInvestigationBlock
              recommendation={recommendation}
              busy={busy}
              reuse={reuse}
              onSubmit={onSubmitEvidence}
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void onDecide('IGNORED')}
              disabled={busy}
            >
              <X className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Ignorar esta recomendação
            </Button>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <p className="text-sm text-muted-foreground">
                {recommendation.suggestion}
              </p>

              {investigated && evidence && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <Badge variant="tag">
                    Seção: {SECTION_LABELS[recommendation.targetSection]}
                  </Badge>
                  {evidence.keywords.map((keyword) => (
                    <Badge key={keyword} variant="default">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              )}

              {!editing && (
                <div className="space-y-1 pt-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-subtle-foreground">
                    {recommendation.decision === 'EDITED'
                      ? 'Seu texto'
                      : 'Texto sugerido'}
                  </p>
                  <p className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-sm text-foreground">
                    {appliedText}
                  </p>
                </div>
              )}
            </div>

            {editing ? (
              <div className="space-y-2">
                <Textarea
                  label="Edite o texto que entrará no seu currículo"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  rows={4}
                  maxLength={2000}
                  autoFocus
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={saveEdit}
                    disabled={busy || draft.trim().length < 10}
                  >
                    <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    Salvar edição
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditing(false)}
                    disabled={busy}
                  >
                    Cancelar
                  </Button>
                </div>
                {draft.trim().length < 10 && (
                  <p className="text-xs text-subtle-foreground">
                    O texto precisa ter pelo menos 10 caracteres.
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {decided ? (
                  <>
                    {!ignored && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={startEditing}
                        disabled={busy}
                      >
                        <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                        Editar texto
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void onDecide('PENDING')}
                      disabled={busy}
                    >
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      Desfazer decisão
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      size="sm"
                      onClick={() => void onDecide('ACCEPTED')}
                      disabled={busy}
                    >
                      <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      Aceitar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={startEditing}
                      disabled={busy}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void onDecide('IGNORED')}
                      disabled={busy}
                    >
                      <X className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      Ignorar
                    </Button>
                  </>
                )}

                {investigated && !ignored && (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={askAlternative}
                      disabled={busy}
                    >
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      Pedir alternativa
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void onClearEvidence()}
                      disabled={busy}
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                      Trocar evidência
                    </Button>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
