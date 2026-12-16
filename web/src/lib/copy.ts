import { BRAND } from './brand'

/**
 * Módulo central de copy.
 *
 * Guarda os termos recorrentes, reutilizados em várias telas, para manter a voz
 * consistente e facilitar futura i18n. Strings específicas de uma tela seguem
 * inline nos componentes.
 */
export const copy = {
  brand: BRAND,

  /** Ações de entrevista. */
  session: {
    start: 'Iniciar entrevista',
    startFirst: 'Iniciar minha primeira entrevista',
    new: 'Nova entrevista',
    active: 'Entrevista ativa',
    end: 'Encerrar entrevista',
  },

  /** Presença do entrevistador nas telas. */
  observer: {
    /** Rótulo de presença nas telas de entrevista. */
    label: `${BRAND.name} • observando`,
    /** Texto exibido enquanto a resposta é avaliada. */
    reading: `A ${BRAND.name} está lendo sua abordagem`,
  },

  /** Histórico reenquadrado como memória construída. */
  timeline: {
    label: 'Linha do tempo',
    view: 'Ver linha do tempo',
    back: 'Voltar à linha do tempo',
  },

  /** Estado de conta nova: nunca mostrar "0"/"sem dados"/"%". */
  empty: {
    evidence: 'Ainda coletando evidências',
    noEvidenceYet: 'Nenhuma evidência ainda',
  },
} as const

export type Copy = typeof copy
