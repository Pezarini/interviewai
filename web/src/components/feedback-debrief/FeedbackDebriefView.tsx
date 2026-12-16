'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MessageSquareText,
  RefreshCw,
  Sparkles,
  Target,
  UserRound,
  Zap,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { AnimatedBar } from '@/components/motion/animated-bar'
import { Reveal } from '@/components/motion/reveal'
import { ScoreRing } from '@/components/atoms/score-ring'
import { cn } from '@/lib/utils'
import type { InterviewSession } from '@/lib/service/client'
import {
  buildFeedbackDebriefViewModel,
  type DebriefDimension,
  type DebriefGrowthArea,
  type DebriefNextStep,
  type FeedbackDebriefViewModel,
} from './feedback-debrief-view-model'
import { BRAND } from '@/lib/brand'

interface FeedbackDebriefViewProps {
  session: InterviewSession
}

const priorityLabel = {
  high: 'Prioridade alta',
  medium: 'Prioridade média',
  low: 'Prioridade baixa',
}

const priorityClass = {
  high: 'border-danger/30 bg-danger/10 text-danger',
  medium: 'border-warning/30 bg-warning/10 text-warning',
  low: 'border-border bg-elevated text-muted-foreground',
}

const dimensionToneClass: Record<DebriefDimension['tone'], string> = {
  violet: 'bg-primary',
  amber: 'bg-warning',
  blue: 'bg-info',
}

export function FeedbackDebriefView({ session }: FeedbackDebriefViewProps) {
  const model = buildFeedbackDebriefViewModel(session)

  return (
    <div className="mx-auto w-full max-w-[1040px] space-y-5 sm:space-y-6">
      <PageHeader model={model} sessionId={session.id} />

      <Reveal>
        <FeedbackDebriefHero model={model} />
      </Reveal>

      <Reveal delay={0.04}>
        <EvaluationDimensions dimensions={model.dimensions} />
      </Reveal>

      <Reveal delay={0.08}>
        <SeniorityPerception seniority={model.seniority} />
      </Reveal>

      <Reveal delay={0.12}>
        <ImprovementAreas areas={model.growthAreas} />
      </Reveal>

      <Reveal delay={0.16}>
        <NextStepsPanel steps={model.nextSteps} />
      </Reveal>
    </div>
  )
}

function PageHeader({
  model,
}: {
  model: FeedbackDebriefViewModel
  sessionId: string
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-3">
        <Button variant="ghost" size="sm" className="-ml-2 text-muted-foreground" asChild>
          <Link href="/history">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Voltar à linha do tempo
          </Link>
        </Button>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Feedback da entrevista
          </h1>
          <p className="text-sm text-muted-foreground">
            Esta entrevista refinou o que a {BRAND.name} entende sobre você.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden />
              {model.meta.typeLabel}
            </span>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden />
              {model.meta.dateLabel}
            </span>
            {model.meta.durationLabel && (
              <>
                <span aria-hidden>·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden />
                  {model.meta.durationLabel}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button size="sm" asChild>
          <Link href="/interview">
            <Sparkles className="h-4 w-4" aria-hidden />
            Nova entrevista
          </Link>
        </Button>
      </div>
    </header>
  )
}

function FeedbackDebriefHero({ model }: { model: FeedbackDebriefViewModel }) {
  return (
    <Card className="relative overflow-hidden rounded-3xl border-border/80 bg-surface p-5 shadow-card sm:p-7 lg:p-8">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_15%,hsl(var(--primary)/0.16),transparent_34%),radial-gradient(circle_at_82%_22%,hsl(var(--info)/0.10),transparent_28%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/35 to-transparent" />

      <div className="relative grid gap-7 lg:grid-cols-[180px_1fr_220px] lg:items-center">
        <div className="flex justify-center lg:justify-start">
          {model.score.value === null ? (
            <div className="flex h-40 w-40 flex-col items-center justify-center rounded-full border border-dashed border-border bg-elevated px-4 text-center">
              <Sparkles className="h-8 w-8 text-primary-soft" aria-hidden />
              <span className="mt-3 text-sm font-medium text-foreground">
                Evidência insuficiente
              </span>
            </div>
          ) : (
            <ScoreRing value={model.score.value} size="lg" label="de 100" />
          )}
        </div>

        <div className="space-y-4">
          <Badge variant="primary" className="w-fit">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            Leitura da {BRAND.name}
          </Badge>
          <div className="space-y-3">
            <p className="text-sm font-medium text-primary-soft">
              {model.score.label}
            </p>
            <h2 className="max-w-2xl text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
              {model.headline}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {model.score.description ??
                `A leitura abaixo destaca o que a ${BRAND.name} observou nesta entrevista: clareza das decisões, profundidade dos trade-offs e maturidade do raciocínio.`}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-background/40 p-5">
          <div className="flex flex-col items-center text-center">
            <AIOrb />
            <p className="mt-4 text-sm font-semibold text-foreground">
              {BRAND.name}
            </p>
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
              Online
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Leitura calibrada para prática técnica conversacional.
            </p>
          </div>
        </div>
      </div>
    </Card>
  )
}

function AIOrb() {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className="relative flex h-20 w-20 items-center justify-center rounded-full border border-primary/25 bg-primary/10"
      animate={reduce ? undefined : { scale: [1, 1.035, 1] }}
      transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <div className="absolute inset-2 rounded-full border border-primary/20 bg-elevated" />
      <div className="absolute inset-5 rounded-full bg-primary/20" />
      <Brain className="relative h-7 w-7 text-primary-soft" aria-hidden />
    </motion.div>
  )
}

function EvaluationDimensions({
  dimensions,
}: {
  dimensions: DebriefDimension[]
}) {
  return (
    <Card className="rounded-3xl border-border/80 bg-surface p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-2">
        <Zap className="h-4 w-4 text-primary-soft" aria-hidden />
        <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-primary-soft">
          Dimensões observadas nesta entrevista
        </h2>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {dimensions.map((dimension) => (
          <div
            key={dimension.label}
            className="rounded-2xl border border-border/70 bg-background/35 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-foreground">
                {dimension.label}
              </p>
              {dimension.value !== null && (
                <span className="text-xs font-medium tabular-nums text-muted-foreground">
                  {dimension.value}/100
                </span>
              )}
            </div>
            <p className="mt-3 min-h-[64px] text-sm leading-relaxed text-muted-foreground">
              {dimension.summary}
            </p>
            <AnimatedBar
              value={dimension.value ?? 0}
              delay={0.1}
              className={dimensionToneClass[dimension.tone]}
              trackClassName="mt-4 bg-elevated"
            />
          </div>
        ))}
      </div>
    </Card>
  )
}

function SeniorityPerception({
  seniority,
}: {
  seniority: FeedbackDebriefViewModel['seniority']
}) {
  return (
    <Card className="rounded-3xl border-border/80 bg-surface p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-2">
        <UserRound className="h-4 w-4 text-primary-soft" aria-hidden />
        <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-primary-soft">
          Como a {BRAND.name} leu você aqui
        </h2>
      </div>

      <div className="grid gap-5 md:grid-cols-[1fr_1.35fr] md:items-center">
        {seniority.hasComparison ? (
          <div className="flex flex-wrap items-center gap-3">
            <SeniorityChip label="Leitura" value={seniority.perceived!} />
            <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden />
            <SeniorityChip label="Alvo" value={seniority.target!} accent />
          </div>
        ) : (
          <div className="rounded-2xl border border-border/70 bg-background/35 p-4">
            <p className="text-sm font-semibold text-foreground">
              Leitura qualitativa
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Esta entrevista ainda não trouxe comparação completa de senioridade.
            </p>
          </div>
        )}

        <p className="text-sm leading-relaxed text-muted-foreground">
          {seniority.readout}
        </p>
      </div>
    </Card>
  )
}

function SeniorityChip({
  label,
  value,
  accent,
}: {
  label: string
  value: string
  accent?: boolean
}) {
  return (
    <div
      className={cn(
        'min-w-32 rounded-2xl border p-4',
        accent
          ? 'border-warning/25 bg-warning/10'
          : 'border-primary/25 bg-primary/10',
      )}
    >
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold text-foreground">{value}</p>
    </div>
  )
}

function ImprovementAreas({ areas }: { areas: DebriefGrowthArea[] }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2 px-1">
        <Target className="h-4 w-4 text-primary-soft" aria-hidden />
        <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-primary-soft">
          Onde a {BRAND.name} quer observar mais
        </h2>
      </div>

      <div className="space-y-3">
        {areas.map((area, index) => (
          <Card
            key={`${area.title}-${index}`}
            className="rounded-3xl border-border/80 bg-surface p-5 transition-colors hover:border-border-strong sm:p-6"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex gap-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-elevated text-primary-soft">
                  <Target className="h-4 w-4" aria-hidden />
                </span>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-foreground">
                      {area.title}
                    </h3>
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-[11px] font-medium',
                        priorityClass[area.priority],
                      )}
                    >
                      {priorityLabel[area.priority]}
                    </span>
                  </div>
                  <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                    {area.whatHappened}
                  </p>
                </div>
              </div>

            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <InsightBlock title="Por que importa" text={area.soWhat} />
              <InsightBlock title="Como evoluir" text={area.fix} />
            </div>
          </Card>
        ))}
      </div>
    </section>
  )
}

function InsightBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-background/35 p-4">
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {title}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-foreground/90">{text}</p>
    </div>
  )
}

function NextStepsPanel({ steps }: { steps: DebriefNextStep[] }) {
  return (
    <Card className="rounded-3xl border-border/80 bg-surface p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 text-primary-soft" aria-hidden />
        <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-primary-soft">
          Próximas evidências a coletar
        </h2>
      </div>

      <ol className="space-y-4">
        {steps.map((step, index) => (
          <li key={`${step.action}-${index}`} className="flex gap-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-sm font-semibold text-primary-soft">
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-foreground">
                  {step.action}
                </p>
                <Badge variant={step.tone === 'recommended' ? 'primary' : 'warning'}>
                  {step.tone === 'recommended' ? 'Recomendado' : 'Importante'}
                </Badge>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {step.why}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  )
}