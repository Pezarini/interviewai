'use client'

import * as React from 'react'
import { Search, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/Textarea'
import type {
  EvidenceInvestigationResult,
  RecommendationView,
  RiEvidenceType,
  SubmitEvidenceInput,
} from '@/lib/service/resume-intelligence.types'
import { BRAND } from '@/lib/brand'

export const EVIDENCE_TYPE_OPTIONS: {
  value: RiEvidenceType
  label: string
}[] = [
  { value: 'professional', label: 'Experiência profissional' },
  { value: 'freelance', label: 'Freelance / autônomo' },
  { value: 'personal_project', label: 'Projeto pessoal' },
  { value: 'open_source', label: 'Open source' },
  { value: 'academic_project', label: 'Projeto acadêmico' },
  { value: 'certification', label: 'Certificação' },
  { value: 'course', label: 'Curso' },
  { value: 'theoretical', label: 'Estudo teórico' },
  { value: 'none', label: 'Não usei' },
]

export const EVIDENCE_TYPE_LABEL = Object.fromEntries(
  EVIDENCE_TYPE_OPTIONS.map((option) => [option.value, option.label]),
) as Record<RiEvidenceType, string>

const MIN_ANSWER = 10

/**
 * Conversa curta de investigação de evidência (fortalecer candidatura).
 * O usuário escolhe a força (chip) e conta rapidamente o que fez; o backend
 * roda as duas etapas (extração → geração). Trata needs_confirmation
 * (divergência tipo↔conteúdo) e unresolvable (com no máximo um follow-up).
 */
export function EvidenceInvestigationBlock({
  recommendation,
  busy,
  reuse,
  onSubmit,
}: {
  recommendation: RecommendationView
  busy: boolean
  /** Evidência já contada que cobre este requisito (reuso confirmado). */
  reuse?: { evidenceId: string; evidenceType: RiEvidenceType; summary: string } | null
  onSubmit: (
    input: SubmitEvidenceInput,
  ) => Promise<EvidenceInvestigationResult | null>
}) {
  const [evidenceType, setEvidenceType] = React.useState<RiEvidenceType | null>(
    null,
  )
  const [answer, setAnswer] = React.useState('')
  const [message, setMessage] = React.useState<string | null>(null)
  const [mismatch, setMismatch] = React.useState<
    EvidenceInvestigationResult['typeMismatch']
  >(null)
  const [unresolvedCount, setUnresolvedCount] = React.useState(0)

  const isNone = evidenceType === 'none'
  const canSubmit =
    !!evidenceType && (isNone || answer.trim().length >= MIN_ANSWER)

  const handleResult = (result: EvidenceInvestigationResult | null) => {
    if (!result) return
    if (result.status === 'needs_confirmation') {
      setMismatch(result.typeMismatch)
      setMessage(null)
      return
    }
    if (result.status === 'unresolvable') {
      setMismatch(null)
      setMessage(result.message)
      setUnresolvedCount((count) => count + 1)
      return
    }
    // resolved / unchanged → o card troca para o modo "resolvido".
    setMismatch(null)
    setMessage(null)
  }

  const submit = async (input: SubmitEvidenceInput) => {
    handleResult(await onSubmit(input))
  }

  const insufficient = unresolvedCount >= 2

  return (
    <div className="space-y-3 rounded-xl border border-border bg-elevated/50 p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Search className="h-4 w-4 text-primary" aria-hidden />
        Você tem evidência real disso — em qualquer contexto?
      </div>
      <p className="text-xs text-muted-foreground">
        Não encontramos isso no seu currículo. Se você já usou — no trabalho, num
        projeto, curso ou estudo — conte rapidamente e a {BRAND.name} transforma em texto,
        sem exagerar.
      </p>

      {reuse && (
        <div className="space-y-2 rounded-lg border border-primary/25 bg-primary/5 p-3">
          <p className="text-xs text-foreground">
            Você já contou uma evidência que cobre este requisito:{' '}
            <span className="italic">“{reuse.summary}”</span>
          </p>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() =>
              void submit({
                evidenceType: reuse.evidenceType,
                reuseEvidenceId: reuse.evidenceId,
              })
            }
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Aplicar essa evidência aqui
          </Button>
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-subtle-foreground">
          Isso foi…
        </p>
        <div className="flex flex-wrap gap-1.5">
          {EVIDENCE_TYPE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={busy}
              onClick={() => {
                setEvidenceType(option.value)
                setMismatch(null)
              }}
              className={`rounded-full border px-3 py-1 text-xs transition-colors disabled:opacity-50 ${
                evidenceType === option.value
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-muted-foreground hover:border-primary/40'
              }`}
              aria-pressed={evidenceType === option.value}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {evidenceType && !isNone && (
        <Textarea
          label="Conte, com um exemplo concreto, o que você fez"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Ex.: desenvolvi uma API em Java com Spring num projeto pessoal."
        />
      )}

      {mismatch && (
        <div className="space-y-2 rounded-lg border border-warning/40 bg-warning/10 p-3">
          <p className="text-xs text-warning">
            Isso parece <strong>{EVIDENCE_TYPE_LABEL[mismatch.proposedType]}</strong>{' '}
            — {mismatch.reason}. Como quer registrar?
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() =>
                void submit({ evidenceType: mismatch.proposedType, answer })
              }
            >
              Marcar como {EVIDENCE_TYPE_LABEL[mismatch.proposedType]}
            </Button>
            {evidenceType && (
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => void submit({ evidenceType, answer })}
              >
                Manter {EVIDENCE_TYPE_LABEL[evidenceType]}
              </Button>
            )}
          </div>
        </div>
      )}

      {message && !mismatch && (
        <p
          className={`rounded-lg border px-3 py-2 text-xs ${
            insufficient
              ? 'border-border bg-elevated/60 text-muted-foreground'
              : 'border-warning/30 bg-warning/10 text-warning'
          }`}
        >
          {insufficient
            ? 'Não foi possível transformar isso em evidência. Você pode tentar com outro exemplo ou ignorar esta recomendação.'
            : message}
        </p>
      )}

      {!mismatch && (
        <Button
          size="sm"
          disabled={busy || !canSubmit}
          onClick={() =>
            void submit(
              isNone
                ? { evidenceType: 'none' }
                : { evidenceType: evidenceType as RiEvidenceType, answer },
            )
          }
        >
          <Search className="mr-1.5 h-3.5 w-3.5" aria-hidden />
          {busy ? 'Investigando…' : 'Investigar'}
        </Button>
      )}
    </div>
  )
}
