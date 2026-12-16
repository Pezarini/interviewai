import { Fragment } from 'react'
import {
  Activity,
  ArrowRight,
  Briefcase,
  ChevronDown,
  Code2,
  MessageCircle,
  Send,
} from 'lucide-react'
import { Container } from '@/components/ui/container'
import { SectionEyebrow } from '@/components/ui/section-eyebrow'
import { SectionHeader } from '@/components/ui/section-header'
import { GradientText } from '@/components/ui/gradient-text'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Reveal } from '@/components/motion/reveal'
import { Stagger, StaggerItem } from '@/components/motion/stagger'
import { ScoreRing } from '@/components/atoms/score-ring'
import { ScoreBar } from '@/components/atoms/score-bar'
import { ProgressBadge } from '@/components/atoms/progress-badge'
import { TopicChip } from '@/components/atoms/topic-chip'
import { StepCard } from './StepCard'
import { howItWorksOutcomes, howItWorksSteps } from '@/data/landing'

function ConfigMockup() {
  const rows = [
    { icon: Code2, label: 'Backend' },
    { icon: Activity, label: 'Node.js' },
    { icon: Briefcase, label: 'Pleno' },
    { icon: MessageCircle, label: 'Técnica + Comportamental' },
  ]
  return (
    <div className="rounded-xl border border-border bg-elevated/60 p-4">
      <p className="text-xs font-medium text-muted-foreground">
        Vamos começar pelo seu contexto
      </p>
      <div className="mt-3 space-y-2">
        {rows.map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2.5"
          >
            <span className="flex items-center gap-2 text-sm text-foreground">
              <Icon className="h-4 w-4 text-primary-soft" />
              {label}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-subtle-foreground" />
          </div>
        ))}
        <Button size="sm" className="mt-3 w-full">
          Salvar e continuar
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}

function AnswerMockup() {
  return (
    <div className="rounded-xl border border-border bg-elevated/60 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          Pergunta 04/10
        </span>
        <ProgressBadge current={4} total={10} />
      </div>
      <p className="mt-3 text-sm font-medium leading-snug text-foreground text-balance">
        Como você evitaria duplicidade em chamadas de criação quando o cliente
        sofre um timeout e tenta novamente?
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <TopicChip>Idempotency</TopicChip>
        <TopicChip>Retry Safe</TopicChip>
        <TopicChip>API Design</TopicChip>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5">
        <span className="flex-1 text-sm text-subtle-foreground">
          Digite sua resposta…
        </span>
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Send className="h-3.5 w-3.5" />
        </span>
      </div>
    </div>
  )
}

function FeedbackMockup() {
  return (
    <div className="rounded-xl border border-border bg-elevated/60 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          Sinal da entrevista
        </span>
        <span className="text-xs text-primary-soft hover:underline cursor-default">
          Ver detalhes →
        </span>
      </div>
      <div className="mt-3 flex items-center gap-4">
        <ScoreRing value={78} label="Bom" size="sm" />
        <div className="flex-1 space-y-2.5">
          <ScoreBar label="Clareza" value={82} delay={0} />
          <ScoreBar label="Trade-offs" value={68} delay={0.08} />
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-surface p-3">
        <Badge variant="primary">Próxima observação</Badge>
        <span className="truncate text-xs text-muted-foreground">
          Decisões de arquitetura sob restrições
        </span>
      </div>
    </div>
  )
}

const stepMockups = [ConfigMockup, AnswerMockup, FeedbackMockup]

function StepArrow() {
  return (
    <div
      aria-hidden
      className="hidden lg:flex items-center justify-center"
    >
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground">
        <ArrowRight className="h-4 w-4" />
      </span>
    </div>
  )
}

export function HowItWorksSection() {
  return (
    <section
      id="como-funciona"
      className="border-t border-border/60 py-20 sm:py-24 lg:py-28"
    >
      <Container size="wide">
        <Reveal>
          <SectionHeader
            eyebrow={<SectionEyebrow>Como funciona</SectionEyebrow>}
            title={
              <>
                Um caminho contínuo para sua{' '}
                <GradientText>evolução real</GradientText>
              </>
            }
            description="Do contexto à evolução contínua: cada entrevista vira evidência e refina o entendimento sobre você."
          />
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-stretch">
          {howItWorksSteps.map((step, i) => {
            const Mockup = stepMockups[i]
            return (
              <Fragment key={step.index}>
                <Reveal delay={i * 0.1}>
                  <StepCard
                    index={step.index}
                    title={step.title}
                    description={step.description}
                  >
                    <Mockup />
                  </StepCard>
                </Reveal>
                {i < howItWorksSteps.length - 1 && <StepArrow />}
              </Fragment>
            )
          })}
        </div>

        {/* Outcomes strip */}
        <div className="mt-20 sm:mt-24">
          <div className="flex items-center gap-4">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-subtle-foreground">
              Resultados que você vê na prática
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <Stagger className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorksOutcomes.map(({ icon: Icon, title, description }) => (
              <StaggerItem key={title} className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-primary-soft">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h4 className="text-sm font-semibold text-foreground">
                    {title}
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </Container>
    </section>
  )
}
