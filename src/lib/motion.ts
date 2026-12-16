import type { Variants, Transition } from 'framer-motion'

export const easeOutExpo: Transition['ease'] = [0.16, 1, 0.3, 1]

export const durations = {
  micro: 0.12,
  short: 0.22,
  medium: 0.4,
  long: 0.6,
} as const

export const stagger = {
  default: 0.06,
  loose: 0.1,
  tight: 0.04,
} as const

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: durations.medium, ease: easeOutExpo },
  },
}

export const fadeInUpStrong: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: durations.long, ease: easeOutExpo },
  },
}

export const staggerContainer = (
  delayChildren = 0,
  staggerChildren: number = stagger.default
): Variants => ({
  hidden: {},
  show: { transition: { delayChildren, staggerChildren } },
})

/**
 * Micro-história do showcase — a única sequência narrativa da página.
 *
 * Cada passo entra depois do anterior, para mostrar a relação entre eles. Toca
 * uma vez e termina estático; sob reduced motion, renderiza direto no estado
 * final.
 */
export const microStory = {
  /** Observações entram primeiro: são a leitura do que foi feito. */
  observations: { delay: 0.15, stagger: 0.1 },
  /** Evidências assentam depois — consequência da observação, não paralela. */
  evidence: { delay: 0.7, stagger: 0.06 },
  /** O Perfil atualiza por último: é onde a ação deixa marca permanente. */
  profile: { delay: 1.15 },
} as const

export const easeOutQuint: Transition['ease'] = [0.22, 1, 0.36, 1]
export const easeInQuint: Transition['ease'] = [0.64, 0, 0.78, 0]

export const drawerDurations = {
  panelOpen: 0.28,
  panelClose: 0.2,
  backdropOpen: 0.18,
  backdropClose: 0.14,
} as const

export const motionTokens = {
  panelOpen: { duration: drawerDurations.panelOpen, ease: easeOutQuint },
  panelClose: { duration: drawerDurations.panelClose, ease: easeInQuint },
  backdropOpen: { duration: drawerDurations.backdropOpen, ease: easeOutQuint },
  backdropClose: { duration: drawerDurations.backdropClose, ease: easeInQuint },
} as const
