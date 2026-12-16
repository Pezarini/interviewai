/**
 * Fonte única da marca. Para trocar o nome, a frase curta ou o logo em texto,
 * basta editar este arquivo. O ícone da aba fica em `src/app/icon.svg`.
 */
export const BRAND = {
  name: 'InterviewAI',
  /** Usado como logo onde o nome inteiro não cabe. */
  monogram: 'IA',
  tagline: 'Entrevistas e currículo com IA.',
  repository: 'https://github.com/Pezarini/interviewai-api',
  url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
} as const

export type Brand = typeof BRAND
