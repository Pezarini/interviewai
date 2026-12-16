'use client'

import type { ReactNode } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  FileText,
  Info,
  Star,
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

import { ScoreRing } from '@/components/atoms/score-ring'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Reveal } from '@/components/motion/reveal'
import type { DiagnosisViewModel } from './diagnosis-view-model'

function ExcerptQuote({ text }: { text: string }) {
  return (
    <p className="mt-1.5 rounded-lg border border-border bg-elevated/60 px-3 py-2 text-xs italic text-muted-foreground">
      “{text}”
    </p>
  )
}

function SectionCard({
  icon,
  title,
  tone,
  children,
}: {
  icon: ReactNode
  title: string
  tone: 'success' | 'warning' | 'info'
  children: ReactNode
}) {
  const toneClass =
    tone === 'success'
      ? 'text-success'
      : tone === 'warning'
        ? 'text-warning'
        : 'text-primary-soft'

  return (
    <Card tone="surface" className="h-full">
      <CardContent className="space-y-4 pt-6">
        <div className={`flex items-center gap-2 ${toneClass}`}>
          {icon}
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        </div>
        {children}
      </CardContent>
    </Card>
  )
}

export function DiagnosisView({
  model,
  onStrengthen,
}: {
  model: DiagnosisViewModel
  onStrengthen?: () => void
}) {
  return (
    <div className="space-y-6">
      {/* Hero — fitLabel qualitativo no centro do ring (nunca o número). */}
      <Reveal>
        <Card tone="elevated">
          <CardContent className="flex flex-col items-center gap-8 pt-6 sm:flex-row">
            <ScoreRing
              value={model.ringPercent}
              size="lg"
              className="shrink-0"
              centerContent={
                <>
                  <span className="text-xs text-muted-foreground">Força geral</span>
                  <span className="text-2xl font-semibold text-foreground">
                    {model.fitLabel}
                  </span>
                  <span className="text-xs text-muted-foreground">Adesão à vaga</span>
                </>
              }
            />
            <div className="min-w-0 space-y-3 text-center sm:text-left">
              <h2 className="text-lg font-semibold text-foreground">
                {model.headline}
              </h2>
              <p className="text-sm text-muted-foreground">{model.summaryParagraph}</p>
              <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                {model.strongCount > 0 && (
                  <Badge variant="success">
                    {model.strongCount === 1
                      ? '1 evidência forte'
                      : `${model.strongCount} evidências fortes`}
                  </Badge>
                )}
                {model.gapCount > 0 && (
                  <Badge variant="warning">
                    {model.gapCount === 1
                      ? '1 lacuna importante'
                      : `${model.gapCount} lacunas importantes`}
                  </Badge>
                )}
                {model.lowConfidence && (
                  <Badge variant="default">Leitura com pouco material</Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </Reveal>

      {/* Três seções de evidência — cada item rastreável. */}
      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          icon={<CheckCircle2 className="h-4.5 w-4.5" aria-hidden />}
          title="Evidências fortes"
          tone="success"
        >
          {model.strongEvidences.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma evidência forte encontrada para os requisitos da vaga.
            </p>
          ) : (
            <ul className="space-y-4">
              {model.strongEvidences.map((item) => (
                <li key={item.requirementId}>
                  <p className="text-sm font-medium text-foreground">
                    {item.requirementText}
                  </p>
                  <p className="text-sm text-muted-foreground">{item.note}</p>
                  {item.resumeExcerpt && <ExcerptQuote text={item.resumeExcerpt} />}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          icon={<AlertTriangle className="h-4.5 w-4.5" aria-hidden />}
          title="Lacunas prioritárias"
          tone="warning"
        >
          {model.priorityGaps.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma lacuna prioritária — os requisitos essenciais têm evidência.
            </p>
          ) : (
            <ul className="space-y-4">
              {model.priorityGaps.map((item) => (
                <li key={item.requirementId}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">
                      {item.requirementText}
                    </p>
                    {item.severity === 'alta' && (
                      <Badge variant="danger">alta</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{item.whyItMatters}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          icon={<Star className="h-4.5 w-4.5" aria-hidden />}
          title="Diferenciais"
          tone="info"
        >
          {model.differentiators.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Sem diferenciais mapeados além dos requisitos da vaga.
            </p>
          ) : (
            <ul className="space-y-4">
              {model.differentiators.map((item) => (
                <li key={item.itemId}>
                  <p className="text-sm text-muted-foreground">{item.note}</p>
                  {item.resumeExcerpt && <ExcerptQuote text={item.resumeExcerpt} />}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {/* Próximo passo + contexto da análise. */}
      <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
        <Card tone="surface">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                Próximo passo recomendado
              </p>
              <p className="text-sm text-muted-foreground">
                Aplique as recomendações prioritárias e gere uma versão aprimorada do
                seu currículo.
              </p>
            </div>
            <Button
              onClick={onStrengthen}
              disabled={!onStrengthen}
              title={onStrengthen ? undefined : 'Disponível na próxima etapa'}
            >
              Fortalecer candidatura
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
            </Button>
          </CardContent>
        </Card>

        <Card tone="surface">
          <CardContent className="space-y-3 pt-6">
            <p className="text-sm font-semibold text-foreground">Sobre esta análise</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 shrink-0" aria-hidden />
                <span className="min-w-0 truncate">
                  {model.about.roleTitle}
                  {model.about.company ? ` · ${model.about.company}` : ''}
                </span>
              </li>
              {model.about.analyzedAt && (
                <li className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 shrink-0" aria-hidden />
                  Analisado em{' '}
                  {format(new Date(model.about.analyzedAt), 'dd/MM/yyyy', {
                    locale: ptBR,
                  })}
                </li>
              )}
              <li className="flex items-center gap-2">
                <FileText className="h-4 w-4 shrink-0" aria-hidden />
                <span className="min-w-0 truncate">{model.about.resumeFileName}</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <p className="flex items-center gap-2 text-xs text-subtle-foreground">
        <Info className="h-3.5 w-3.5 shrink-0" aria-hidden />
        Este diagnóstico é baseado na descrição da vaga e no seu currículo. Toda
        evidência citada vem literalmente desses documentos.
      </p>
    </div>
  )
}
