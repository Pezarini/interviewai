import type { InterviewType } from '@/lib/service/types'
import { BRAND } from '@/lib/brand'

export interface InterviewPersona {
  name: string
  role: string
  avatarSrc?: string | null
}

export interface InterviewSection {
  slug: string
  label: string
}

export interface InterviewScenario {
  description: string
  requirements: string[]
}

export interface InterviewTemplate {
  title: string
  company: string
  seniorityLabel: string
  persona: InterviewPersona
  sections: InterviewSection[]
  scenario: InterviewScenario
}

const TECHNICAL_TEMPLATE: InterviewTemplate = {
  title: 'Entrevista técnica',
  company: '',
  seniorityLabel: '',
  persona: {
    name: BRAND.name,
    role: 'Leitura técnica',
    avatarSrc: null,
  },
  sections: [
    { slug: 'abertura', label: 'Abertura e contexto' },
    { slug: 'aprofundamento', label: 'Aprofundamento técnico' },
    { slug: 'decisoes', label: 'Decisões e trade-offs' },
    { slug: 'casos', label: 'Casos e exemplos' },
    { slug: 'encerramento', label: 'Encerramento' },
  ],
  scenario: {
    description:
      `A ${BRAND.name} conduz a conversa a partir do seu perfil. Explicite decisões, trade-offs e contexto — é o que vira evidência.`,
    requirements: [],
  },
}

const BEHAVIORAL_TEMPLATE: InterviewTemplate = {
  title: 'Entrevista comportamental',
  company: '',
  seniorityLabel: '',
  persona: {
    name: BRAND.name,
    role: 'Leitura comportamental',
    avatarSrc: null,
  },
  sections: [
    { slug: 'abertura', label: 'Abertura e contexto' },
    { slug: 'ownership', label: 'Ownership e iniciativa' },
    { slug: 'colaboracao', label: 'Colaboração e conflito' },
    { slug: 'resultado', label: 'Entrega e impacto' },
    { slug: 'aprendizado', label: 'Aprendizado e falhas' },
    { slug: 'encerramento', label: 'Encerramento' },
  ],
  scenario: {
    description:
      `A ${BRAND.name} explora casos reais da sua trajetória. Traga contexto, ação, resultado e aprendizado.`,
    requirements: [],
  },
}

const CULTURAL_TEMPLATE: InterviewTemplate = {
  title: 'Entrevista cultural',
  company: '',
  seniorityLabel: '',
  persona: {
    name: BRAND.name,
    role: 'Leitura cultural',
    avatarSrc: null,
  },
  sections: [
    { slug: 'abertura', label: 'Abertura e expectativas' },
    { slug: 'valores', label: 'Valores e princípios' },
    { slug: 'autonomia', label: 'Autonomia e ambiente' },
    { slug: 'colaboracao', label: 'Colaboração e feedback' },
    { slug: 'crescimento', label: 'Crescimento e propósito' },
    { slug: 'encerramento', label: 'Encerramento' },
  ],
  scenario: {
    description:
      `A ${BRAND.name} explora alinhamento de valores, ambiente e propósito. Responda com naturalidade e exemplos concretos.`,
    requirements: [],
  },
}

const FALLBACK_TEMPLATE: InterviewTemplate = {
  title: 'Entrevista',
  company: '',
  seniorityLabel: '',
  persona: {
    name: BRAND.name,
    role: 'Leitura',
    avatarSrc: null,
  },
  sections: [
    { slug: 'abertura', label: 'Abertura' },
    { slug: 'desenvolvimento', label: 'Desenvolvimento' },
    { slug: 'encerramento', label: 'Encerramento' },
  ],
  scenario: {
    description: `Conversa estruturada com a ${BRAND.name}.`,
    requirements: [],
  },
}

export const INTERVIEW_TEMPLATES: Record<InterviewType, InterviewTemplate> = {
  TECHNICAL: TECHNICAL_TEMPLATE,
  BEHAVIORAL: BEHAVIORAL_TEMPLATE,
  CULTURAL: CULTURAL_TEMPLATE,
}

export function getInterviewTemplate(type: InterviewType | undefined | null): InterviewTemplate {
  if (!type) return FALLBACK_TEMPLATE
  return INTERVIEW_TEMPLATES[type] ?? FALLBACK_TEMPLATE
}
