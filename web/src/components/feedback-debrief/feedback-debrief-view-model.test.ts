import assert from 'node:assert/strict'
import { buildFeedbackDebriefViewModel } from './feedback-debrief-view-model'
import type { InterviewSession } from '@/lib/service/client'

const baseSession = {
  id: 'session-1',
  status: 'COMPLETED',
  mode: 'TEXT',
  interviewType: 'TECHNICAL',
  createdAt: '2026-05-20T10:00:00.000Z',
  startedAt: '2026-05-20T10:00:00.000Z',
  completedAt: '2026-05-20T10:35:00.000Z',
  lastActivityAt: '2026-05-20T10:35:00.000Z',
  currentQuestion: null,
  currentTurnOrder: null,
  progress: { answeredTurns: 2, totalTurns: 2, remainingTurns: 0 },
  turns: [
    {
      id: 'turn-1',
      order: 1,
      question: 'Como voce desenharia esse sistema?',
      answer: 'Eu comecaria por filas e cache.',
      scoreClarity: 6,
      scoreDepth: 5,
      scoreRelevance: 7,
      scoreStructure: 4,
      createdAt: '2026-05-20T10:05:00.000Z',
    },
    {
      id: 'turn-2',
      order: 2,
      question: 'Quais trade-offs voce faria?',
      answer: 'Eu compararia consistencia e latencia.',
      scoreClarity: 7,
      scoreDepth: 6,
      scoreRelevance: 6,
      scoreStructure: 5,
      createdAt: '2026-05-20T10:20:00.000Z',
    },
  ],
  feedback: {
    overallScore: undefined,
    scoreBand: '',
    headline: '',
    dimensions: undefined,
    senioritySignal: { perceived: '', target: '', readout: '' },
    strengths: [],
    growthAreas: [],
    themeBreakdown: [],
    nextSteps: [],
    closingNote: '',
  },
} as unknown as InterviewSession

const model = buildFeedbackDebriefViewModel(baseSession)

assert.equal(model.score.value, 58)
assert.equal(model.score.label, 'Base em desenvolvimento')
assert.equal(model.dimensions.length, 3)
assert.deepEqual(
  model.dimensions.map((dimension) => [dimension.label, dimension.value]),
  [
    ['Comunicacao', 55],
    ['Profundidade tecnica', 60],
    ['Estrutura de raciocinio', 45],
  ],
)
assert.equal(model.growthAreas.length, 1)
assert.equal(model.nextSteps.length, 2)
assert.match(model.closingNote, /proximo salto/i)
assert.equal(model.meta.durationLabel, '35 min')

const insufficientSession = {
  ...baseSession,
  feedback: {
    overallScore: null,
    scoreStatus: 'INSUFFICIENT_EVIDENCE',
    scoreBand: 'Score indisponível',
    headline:
      'Não houve respostas suficientes para gerar uma avaliação confiável.',
    dimensions: { communication: 0, technicalDepth: 0 },
    senioritySignal: {
      perceived: 'Evidência insuficiente',
      target: 'Pleno',
      readout: 'A entrevista foi encerrada antes de reunir evidência técnica.',
    },
    strengths: [],
    growthAreas: [],
    themeBreakdown: [],
    nextSteps: [],
    closingNote:
      'Não houve respostas suficientes para gerar uma avaliação confiável.',
  },
} as unknown as InterviewSession

const insufficientModel = buildFeedbackDebriefViewModel(insufficientSession)

assert.equal(insufficientModel.score.value, null)
assert.equal(insufficientModel.score.label, 'Score indisponível')
assert.match(insufficientModel.headline, /Não houve respostas suficientes/)
