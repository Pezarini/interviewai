import type {
  FeedbackPriority,
  InterviewFeedback,
  InterviewSession,
  InterviewTurn,
  InterviewType,
} from '@/lib/service/client'
import { BRAND } from '@/lib/brand'

type PartialFeedback = Partial<InterviewFeedback> | null | undefined

const INSUFFICIENT_SCORE_LABEL = 'Score indisponível'
const INSUFFICIENT_SCORE_COPY =
  'Não houve respostas suficientes para gerar uma avaliação confiável. Responda pelo menos 2 perguntas úteis para receber um score.'

export interface DebriefDimension {
  label: string
  value: number | null
  tone: 'violet' | 'amber' | 'blue'
  summary: string
}

export interface DebriefGrowthArea {
  title: string
  priority: FeedbackPriority
  whatHappened: string
  soWhat: string
  fix: string
}

export interface DebriefNextStep {
  action: string
  why: string
  tone: 'recommended' | 'important'
}

export interface FeedbackDebriefViewModel {
  meta: {
    typeLabel: string
    dateLabel: string
    durationLabel: string | null
    answeredTurns: number
  }
  score: {
    value: number | null
    label: string
    description: string | null
  }
  headline: string
  dimensions: DebriefDimension[]
  seniority: {
    perceived: string | null
    target: string | null
    readout: string
    hasComparison: boolean
  }
  growthAreas: DebriefGrowthArea[]
  nextSteps: DebriefNextStep[]
  closingNote: string
  primaryPracticeLabel: string
}

const INTERVIEW_TYPE_LABEL: Record<InterviewType, string> = {
  BEHAVIORAL: 'Comportamental',
  TECHNICAL: 'Tecnica',
  CULTURAL: 'Cultural',
}

const DEFAULT_CLOSING_NOTE =
  'Voce ja tem uma base para evoluir. O proximo salto vem de estruturar melhor suas decisoes e evidencias.'

export function buildFeedbackDebriefViewModel(
  session: InterviewSession,
): FeedbackDebriefViewModel {
  const feedback = session.feedback as PartialFeedback
  const turns = session.turns ?? []
  const insufficientEvidence = isInsufficientEvidence(feedback)
  const score = insufficientEvidence
    ? null
    : coerceHundred(feedback?.overallScore) ?? deriveOverallScore(turns)
  const dimensions = buildDimensions(feedback, turns, score, insufficientEvidence)
  const weakestDimension = [...dimensions]
    .filter((dimension) => dimension.value !== null)
    .sort((a, b) => (a.value ?? 100) - (b.value ?? 100))[0]

  const growthAreas = buildGrowthAreas(feedback, weakestDimension)
  const nextSteps = buildNextSteps(feedback, growthAreas)
  const firstPractice = growthAreas[0]?.title || weakestDimension?.label || 'este ponto'

  return {
    meta: {
      typeLabel: INTERVIEW_TYPE_LABEL[session.interviewType] ?? 'Entrevista',
      dateLabel: formatDate(session.completedAt ?? session.startedAt ?? session.createdAt),
      durationLabel: formatDuration(session.startedAt, session.completedAt),
      answeredTurns: turns.filter((turn) => hasText(turn.answer)).length,
    },
    score: {
      value: score,
      label: insufficientEvidence
        ? INSUFFICIENT_SCORE_LABEL
        : cleanText(feedback?.scoreBand) || scoreLabel(score),
      description: insufficientEvidence ? INSUFFICIENT_SCORE_COPY : null,
    },
    headline:
      cleanText(feedback?.headline) ||
      (insufficientEvidence ? INSUFFICIENT_SCORE_COPY : '') ||
      headlineFallback(score, weakestDimension?.label ?? null),
    dimensions,
    seniority: buildSeniority(feedback),
    growthAreas,
    nextSteps,
    closingNote: cleanText(feedback?.closingNote) || DEFAULT_CLOSING_NOTE,
    primaryPracticeLabel: `Treinar ${firstPractice.toLowerCase()}`,
  }
}

function buildDimensions(
  feedback: PartialFeedback,
  turns: InterviewTurn[],
  score: number | null,
  insufficientEvidence = false,
): DebriefDimension[] {
  if (insufficientEvidence) {
    return [
      {
        label: 'Comunicacao',
        value: null,
        tone: 'violet',
        summary: 'Não houve respostas suficientes para avaliar esta dimensão.',
      },
      {
        label: 'Profundidade tecnica',
        value: null,
        tone: 'amber',
        summary: 'Não houve evidência técnica mínima para medir profundidade.',
      },
      {
        label: 'Estrutura de raciocinio',
        value: null,
        tone: 'blue',
        summary: 'Responda pelo menos 2 perguntas úteis para avaliar estrutura.',
      },
    ]
  }

  const communication =
    coerceHundred(feedback?.dimensions?.communication) ??
    averageTurnDimension(turns, (turn) => [turn.scoreClarity, turn.scoreStructure])
  const technicalDepth =
    coerceHundred(feedback?.dimensions?.technicalDepth) ??
    averageTurnDimension(turns, (turn) => [turn.scoreDepth, turn.scoreRelevance])
  const reasoningStructure =
    averageTurnDimension(turns, (turn) => [turn.scoreStructure]) ??
    averageNumbers([communication, technicalDepth]) ??
    score

  return [
    {
      label: 'Comunicacao',
      value: communication,
      tone: 'violet',
      summary: dimensionSummary(
        communication,
        'A clareza da resposta e a forma como voce conduziu o raciocinio.',
      ),
    },
    {
      label: 'Profundidade tecnica',
      value: technicalDepth,
      tone: 'amber',
      summary: dimensionSummary(
        technicalDepth,
        'O quanto voce explorou trade-offs, criterios e consequencias tecnicas.',
      ),
    },
    {
      label: 'Estrutura de raciocinio',
      value: reasoningStructure,
      tone: 'blue',
      summary: dimensionSummary(
        reasoningStructure,
        'A organizacao das decisoes, justificativas e proximos passos da solucao.',
      ),
    },
  ]
}

function buildSeniority(feedback: PartialFeedback): FeedbackDebriefViewModel['seniority'] {
  const signal = feedback?.senioritySignal
  const perceived = cleanText(signal?.perceived)
  const target = cleanText(signal?.target)
  return {
    perceived: perceived || null,
    target: target || null,
    readout:
      cleanText(signal?.readout) ||
      `A ${BRAND.name} identificou sinais relevantes, mas a leitura de senioridade ficou limitada pelos detalhes apresentados nas respostas.`,
    hasComparison: Boolean(perceived && target),
  }
}

function buildGrowthAreas(
  feedback: PartialFeedback,
  weakestDimension: DebriefDimension | undefined,
): DebriefGrowthArea[] {
  const areas = Array.isArray(feedback?.growthAreas) ? feedback?.growthAreas : []
  const normalized = areas
    .map((area) => ({
      title: cleanText(area?.title),
      priority: normalizePriority(area?.priority),
      whatHappened: cleanText(area?.whatHappened),
      soWhat: cleanText(area?.soWhat),
      fix: cleanText(area?.fix),
    }))
    .filter((area) => area.title || area.whatHappened || area.soWhat || area.fix)
    .slice(0, 3)
    .map((area) => ({
      title: area.title || fallbackGrowthTitle(weakestDimension),
      priority: area.priority,
      whatHappened:
        area.whatHappened ||
        'A resposta trouxe uma direcao, mas deixou parte do contexto ou das justificativas implicitas.',
      soWhat:
        area.soWhat ||
        `Em sessoes tecnicas, a ${BRAND.name} precisa enxergar como voce decide quando existem trade-offs reais.`,
      fix:
        area.fix ||
        'Antes de responder, organize: contexto, decisao, alternativa descartada, risco e resultado esperado.',
    }))

  if (normalized.length > 0) {
    return normalized
  }

  return [
    {
      title: fallbackGrowthTitle(weakestDimension),
      priority: 'medium',
      whatHappened:
        'A sessao ainda nao trouxe pontos de evolucao estruturados suficientes.',
      soWhat:
        'Sem uma leitura explicita, o melhor caminho e praticar a dimensao mais sensivel identificada pelos sinais disponiveis.',
      fix:
        weakestDimension?.label === 'Profundidade tecnica'
          ? 'Pratique respostas que comparem alternativas, custos, riscos e criterios de decisao.'
          : 'Pratique respostas com inicio, decisao, justificativa, trade-off e fechamento objetivo.',
    },
  ]
}

function buildNextSteps(
  feedback: PartialFeedback,
  growthAreas: DebriefGrowthArea[],
): DebriefNextStep[] {
  const steps = Array.isArray(feedback?.nextSteps) ? feedback?.nextSteps : []
  const normalized = steps
    .map((step, index) => ({
      action: cleanText(step?.action),
      why: cleanText(step?.why),
      tone: index === 0 ? 'recommended' : 'important',
    }))
    .filter((step) => step.action || step.why)
    .slice(0, 3)
    .map((step) => ({
      action: step.action || 'Praticar respostas tecnicas estruturadas',
      why: step.why || `Isso deixa suas decisoes mais legiveis para a leitura da ${BRAND.name}.`,
      tone: step.tone as DebriefNextStep['tone'],
    }))

  if (normalized.length > 0) {
    return normalized
  }

  const primary = growthAreas[0]
  return [
    {
      action: primary?.title
        ? `Reforcar ${primary.title.toLowerCase()}`
        : 'Estruturar respostas tecnicas',
      why: primary?.fix || 'Treine uma resposta com contexto, decisao e trade-off.',
      tone: 'recommended',
    },
    {
      action: 'Adicionar evidencias concretas',
      why: 'Use exemplos reais, consequencias e criterios para projetar mais maturidade tecnica.',
      tone: 'important',
    },
  ]
}

function deriveOverallScore(turns: InterviewTurn[]): number | null {
  const scored = turns
    .filter((turn) => hasText(turn.answer))
    .map((turn) => {
      const clarity = coerceTen(turn.scoreClarity)
      const depth = coerceTen(turn.scoreDepth)
      const relevance = coerceTen(turn.scoreRelevance)
      const structure = coerceTen(turn.scoreStructure)
      if (
        clarity === null &&
        depth === null &&
        relevance === null &&
        structure === null
      ) {
        return null
      }
      return (
        ((clarity ?? 0) +
          (depth ?? 0) * 1.5 +
          (relevance ?? 0) * 1.5 +
          (structure ?? 0)) /
        5
      )
    })
    .filter((value): value is number => value !== null)

  if (scored.length === 0) {
    return null
  }

  return clampHundred((scored.reduce((acc, value) => acc + value, 0) / scored.length) * 10)
}

function averageTurnDimension(
  turns: InterviewTurn[],
  pick: (turn: InterviewTurn) => Array<number | null | undefined>,
): number | null {
  const values = turns
    .filter((turn) => hasText(turn.answer))
    .map((turn) => averageNumbers(pick(turn).map(coerceTen)))
    .filter((value): value is number => value !== null)

  if (values.length === 0) {
    return null
  }

  return clampHundred((values.reduce((acc, value) => acc + value, 0) / values.length) * 10)
}

function averageNumbers(values: Array<number | null | undefined>): number | null {
  const finite = values.filter(
    (value): value is number => typeof value === 'number' && Number.isFinite(value),
  )
  if (finite.length === 0) {
    return null
  }
  return finite.reduce((acc, value) => acc + value, 0) / finite.length
}

function scoreLabel(score: number | null): string {
  if (score === null) {
    return INSUFFICIENT_SCORE_LABEL
  }
  if (score < 35) {
    return 'Abaixo do esperado'
  }
  if (score < 55) {
    return 'Base inicial'
  }
  if (score < 70) {
    return 'Base em desenvolvimento'
  }
  if (score < 85) {
    return 'Acima da barra'
  }
  return 'Sinal forte de senioridade'
}

function headlineFallback(score: number | null, weakestLabel: string | null): string {
  const focus = weakestLabel?.toLowerCase() || 'a estrutura das suas respostas'
  if (score === null) {
    return `A ${BRAND.name} identificou sinais importantes, com oportunidade clara de evoluir em ${focus}.`
  }
  if (score < 55) {
    return `Voce demonstrou base tecnica, mas ainda precisa tornar ${focus} mais explicita para projetar senioridade.`
  }
  if (score < 70) {
    return `Voce teve bons sinais tecnicos, com espaco para aprofundar ${focus} e sustentar melhor suas decisoes.`
  }
  return `Voce projetou maturidade tecnica e pode ganhar ainda mais forca refinando ${focus}.`
}

function dimensionSummary(value: number | null, fallback: string): string {
  if (value === null) {
    return fallback
  }
  if (value < 55) {
    return `${fallback} Este foi um ponto sensivel nesta leitura.`
  }
  if (value < 70) {
    return `${fallback} Houve bons sinais, mas faltou consistencia.`
  }
  return `${fallback} Esta dimensao sustentou bem a percepcao da entrevista.`
}

function fallbackGrowthTitle(weakestDimension: DebriefDimension | undefined): string {
  if (!weakestDimension) {
    return 'Estruturar melhor as respostas'
  }
  if (weakestDimension.label === 'Profundidade tecnica') {
    return 'Aprofundar trade-offs tecnicos'
  }
  if (weakestDimension.label === 'Comunicacao') {
    return 'Comunicar decisoes com mais clareza'
  }
  return 'Dar mais estrutura ao raciocinio'
}

function formatDate(value: string | null | undefined): string {
  if (!value) {
    return 'Data nao informada'
  }
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) {
    return 'Data nao informada'
  }
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatDuration(
  startedAt: string | null | undefined,
  completedAt: string | null | undefined,
): string | null {
  if (!startedAt || !completedAt) {
    return null
  }
  const start = new Date(startedAt).getTime()
  const end = new Date(completedAt).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return null
  }
  return `${Math.round((end - start) / 60_000)} min`
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function hasText(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

function isInsufficientEvidence(feedback: PartialFeedback): boolean {
  return feedback?.scoreStatus === 'INSUFFICIENT_EVIDENCE'
}

function normalizePriority(value: unknown): FeedbackPriority {
  return value === 'high' || value === 'low' || value === 'medium' ? value : 'medium'
}

function coerceHundred(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null
  }
  return clampHundred(value)
}

function coerceTen(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null
  }
  return Math.min(Math.max(Math.round(value), 0), 10)
}

function clampHundred(value: number): number {
  return Math.min(Math.max(Math.round(value), 0), 100)
}
