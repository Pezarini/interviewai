import type { InterviewSession, InterviewTurn } from '@/lib/service/types'
import { getInterviewTemplate, type InterviewSection } from './templates'

export type ChatRole = 'ai' | 'user'

export interface ChatMessage {
  id: string
  role: ChatRole
  text: string
  createdAt?: string
  status: 'delivered' | 'pending'
  isCurrentQuestion?: boolean
}

export type TimelineState = 'done' | 'current' | 'upcoming'

export interface TimelineItem {
  slug: string
  label: string
  state: TimelineState
  elapsedMs: number | null
}

export interface ScenarioContent {
  description: string
  requirements: string[]
}

export type SemanticLabel = 'Em construção' | 'Bom' | 'Muito bom' | 'Excelente'
export type DimensionBand = 'neutral' | 'soft' | 'good' | 'strong'

export interface LiveFeedbackDimension {
  label: 'Cobertura' | 'Clareza' | 'Profundidade' | 'Estrutura'
  semantic: SemanticLabel
  band: DimensionBand
}

export interface LiveFeedback {
  impression: string
  dimensions: LiveFeedbackDimension[]
}

export function selectChatMessages(session: InterviewSession): ChatMessage[] {
  const messages: ChatMessage[] = []
  const sortedTurns = [...session.turns].sort((a, b) => a.order - b.order)

  for (const turn of sortedTurns) {
    messages.push({
      id: `ai-${turn.id}`,
      role: 'ai',
      text: turn.question,
      createdAt: turn.createdAt,
      status: 'delivered',
    })
    if (turn.answer) {
      messages.push({
        id: `user-${turn.id}`,
        role: 'user',
        text: turn.answer,
        createdAt: turn.answeredAt ?? turn.createdAt,
        status: 'delivered',
      })
    }
  }

  const hasUnansweredCurrent =
    session.currentQuestion &&
    !sortedTurns.some(
      (t) => t.question === session.currentQuestion && !t.answer,
    )

  if (hasUnansweredCurrent) {
    messages.push({
      id: `ai-current-${session.currentTurnOrder ?? 'pending'}`,
      role: 'ai',
      text: session.currentQuestion as string,
      status: 'delivered',
      isCurrentQuestion: true,
    })
  }

  if (messages.length === 0 && session.currentQuestion) {
    messages.push({
      id: `ai-bootstrap`,
      role: 'ai',
      text: session.currentQuestion,
      status: 'delivered',
      isCurrentQuestion: true,
    })
  }

  return messages
}

export function selectProgressPercent(session: InterviewSession): number {
  const { answeredTurns, totalTurns } = session.progress
  if (!totalTurns || totalTurns <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((answeredTurns / totalTurns) * 100)))
}

export function selectTopicTimeline(session: InterviewSession): TimelineItem[] {
  const template = getInterviewTemplate(session.interviewType)
  const sections = template.sections
  if (sections.length === 0) return []

  const total = Math.max(1, session.progress.totalTurns)
  const answered = Math.max(0, session.progress.answeredTurns)
  const ratio = Math.min(1, answered / total)
  const currentIndex = Math.min(
    sections.length - 1,
    Math.floor(ratio * sections.length),
  )

  const elapsedBySection = bucketElapsedBySection(session.turns, sections.length)

  return sections.map((section, idx) => {
    let state: TimelineState
    if (idx < currentIndex) state = 'done'
    else if (idx === currentIndex && answered > 0) state = 'current'
    else if (idx === currentIndex && answered === 0) state = 'current'
    else state = 'upcoming'

    return {
      slug: section.slug,
      label: section.label,
      state,
      elapsedMs: state === 'upcoming' ? null : elapsedBySection[idx] ?? 0,
    }
  })
}

function bucketElapsedBySection(
  turns: InterviewTurn[],
  sectionCount: number,
): Array<number | null> {
  if (sectionCount === 0 || turns.length === 0) {
    return Array.from({ length: sectionCount }, () => 0)
  }

  const sorted = [...turns].sort((a, b) => a.order - b.order)
  const buckets: Array<number | null> = Array.from({ length: sectionCount }, () => 0)
  const turnsPerSection = Math.max(1, Math.ceil(sorted.length / sectionCount))

  for (let i = 0; i < sorted.length; i++) {
    const sectionIdx = Math.min(sectionCount - 1, Math.floor(i / turnsPerSection))
    const turn = sorted[i]
    const start = parseTimestamp(turn.createdAt)
    const end = parseTimestamp(turn.answeredAt) ?? Date.now()
    if (start != null) {
      const delta = Math.max(0, end - start)
      buckets[sectionIdx] = (buckets[sectionIdx] ?? 0) + delta
    }
  }

  return buckets
}

function parseTimestamp(value: string | null | undefined): number | null {
  if (!value) return null
  const ts = new Date(value).getTime()
  return Number.isFinite(ts) ? ts : null
}

export function selectScenario(session: InterviewSession): ScenarioContent {
  const template = getInterviewTemplate(session.interviewType)
  return {
    description: template.scenario.description,
    requirements: template.scenario.requirements,
  }
}

export function classifyScoreSemantic(value0to100: number): SemanticLabel {
  if (value0to100 >= 85) return 'Excelente'
  if (value0to100 >= 65) return 'Muito bom'
  if (value0to100 >= 40) return 'Bom'
  return 'Em construção'
}

function classifyBand(value0to100: number, hasAnyScore: boolean): DimensionBand {
  if (!hasAnyScore) return 'neutral'
  if (value0to100 >= 85) return 'strong'
  if (value0to100 >= 65) return 'good'
  if (value0to100 >= 40) return 'soft'
  return 'neutral'
}

function averageScore(
  turns: InterviewTurn[],
  pick: (t: InterviewTurn) => number | null | undefined,
): { value: number; hasAny: boolean } {
  const values = turns
    .map(pick)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  if (values.length === 0) return { value: 0, hasAny: false }
  const sum = values.reduce((acc, v) => acc + v, 0)
  const avg = sum / values.length
  // backend scores podem vir em 0-10 ou 0-100; normaliza para 0-100.
  const normalized = avg > 10 ? avg : avg * 10
  return { value: Math.max(0, Math.min(100, normalized)), hasAny: true }
}

export function selectLiveFeedback(
  session: InterviewSession,
  window = 3,
): LiveFeedback {
  const answered = session.turns
    .filter((t) => t.answer)
    .sort((a, b) => b.order - a.order)
    .slice(0, window)

  const cobertura = averageScore(answered, (t) => t.scoreRelevance ?? null)
  const clareza = averageScore(answered, (t) => t.scoreClarity ?? null)
  const profundidade = averageScore(answered, (t) => t.scoreDepth ?? null)
  const estrutura = averageScore(answered, (t) => t.scoreStructure ?? null)

  const dimensions: LiveFeedbackDimension[] = [
    {
      label: 'Cobertura',
      semantic: cobertura.hasAny ? classifyScoreSemantic(cobertura.value) : 'Em construção',
      band: classifyBand(cobertura.value, cobertura.hasAny),
    },
    {
      label: 'Clareza',
      semantic: clareza.hasAny ? classifyScoreSemantic(clareza.value) : 'Em construção',
      band: classifyBand(clareza.value, clareza.hasAny),
    },
    {
      label: 'Profundidade',
      semantic: profundidade.hasAny ? classifyScoreSemantic(profundidade.value) : 'Em construção',
      band: classifyBand(profundidade.value, profundidade.hasAny),
    },
    {
      label: 'Estrutura',
      semantic: estrutura.hasAny ? classifyScoreSemantic(estrutura.value) : 'Em construção',
      band: classifyBand(estrutura.value, estrutura.hasAny),
    },
  ]

  const impression = selectImpressionText(answered, dimensions)
  return { impression, dimensions }
}

export function selectImpressionText(
  answered: InterviewTurn[],
  dims: LiveFeedbackDimension[],
): string {
  if (answered.length === 0) {
    return 'Aguardando suas primeiras respostas para começar a acompanhar.'
  }
  const bandRank: Record<DimensionBand, number> = {
    neutral: 0,
    soft: 1,
    good: 2,
    strong: 3,
  }
  const avgRank =
    dims.reduce((acc, d) => acc + bandRank[d.band], 0) / Math.max(1, dims.length)

  if (avgRank >= 2.5) return 'Capturando profundidade e clareza fortes no seu raciocínio.'
  if (avgRank >= 1.5) return 'Notando boa consistência técnica até aqui.'
  if (avgRank >= 0.75) return 'Acompanhando seu raciocínio com atenção.'
  return 'Acompanhando o início da conversa.'
}

export function formatElapsed(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return '0:00'
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const mm = String(minutes).padStart(hours > 0 ? 2 : 1, '0')
  const ss = String(seconds).padStart(2, '0')
  if (hours > 0) return `${hours}:${mm}:${ss}`
  return `${mm}:${ss}`
}

export function formatElapsedShort(ms: number | null | undefined): string {
  if (ms == null || ms < 60_000) {
    const seconds = Math.max(0, Math.round((ms ?? 0) / 1000))
    return seconds === 0 ? '—' : `${seconds}s`
  }
  const minutes = Math.round(ms / 60_000)
  return `${minutes} min`
}

// Re-export template type so consumers can import the section shape from one place.
export type { InterviewSection } from './templates'
