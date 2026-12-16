/**
 * Copy do Hero — bloco editorial de abertura da landing.
 *
 * Separado de `data/landing.ts`, que serve as demais seções.
 */

/** Eyebrow do Hero. Fora da composição no momento. */
export const heroBadge = 'A plataforma de evolução profissional contínua'

/**
 * As quebras são explícitas em lg+ — a composição de três linhas é decisão de
 * desenho, não acaso de medida. Abaixo de lg o texto quebra naturalmente.
 *
 * O RITMO é o que a quebra decide. Três linhas de comprimento parecido leem
 * como bloco; curta → longa → média formam uma lente, e a lente é o que dá
 * elegância a uma headline centralizada:
 *
 *     Prepare-se para          15
 *     a carreira que você      19
 *     realmente quer.          15
 *
 * `line3` carrega o gradiente violeta → coral (`.text-hero-gradient`).
 */
export const heroHeadline = {
  line1: 'Prepare-se para',
  line2: 'a carreira que você',
  line3: 'realmente quer.',
} as const

/** Três linhas: duas nomeiam as experiências, a terceira as conecta. */
export const heroSubtitle = {
  line1: 'Treine para entrevistas. Melhore seu currículo.',
  line2: 'Pratique código. Evolua todos os dias.',
  line3: {
    before: 'Tudo conectado ao ',
    accent: 'seu perfil profissional',
    after: '.',
  },
} as const

/**
 * Um único CTA visualmente dominante. O rótulo primário leva ao cadastro.
 *
 * O secundário é âncora real: funciona com JavaScript desligado, e o
 * `scroll-margin-top` global impede que o header fixo cubra o topo do destino.
 */
export const heroCtas = {
  primary: { label: 'Começar agora', href: '/auth/signup' },
  secondary: { label: 'Ver como funciona', href: '#showcase' },
} as const
