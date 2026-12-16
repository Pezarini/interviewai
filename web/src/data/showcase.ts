import type { LucideIcon } from 'lucide-react'
import {
  Braces,
  BriefcaseBusiness,
  FileText,
  Gauge,
  MessagesSquare,
  Network,
  ShieldCheck,
  Sparkle,
} from 'lucide-react'

/**
 * Showcase do Hero: exemplo de uma sessão.
 *
 * Toda a copy vive aqui: abas, desafio, código, rodapé de resultado,
 * observações, evidências, barra de atualização e nota de privacidade.
 */

/** Título acessível da seção (não aparece na tela). */
export const showcaseHeading = 'Seu desenvolvimento, sem pontos soltos.'

/* ─── Abas ──────────────────────────────────────────────────────────────────
 * Cinco áreas da plataforma; apenas Código tem painel, as demais são estados
 * visuais não interativos.
 *
 * `soon` NÃO é o mesmo que `sem painel`: marca capacidade que ainda não existe
 * no produto.
 */
export type ShowcaseTab = {
  id: string
  label: string
  icon: LucideIcon
  /** Este protótipo renderiza o painel desta aba. */
  hasPanel: boolean
  /** A capacidade ainda não existe no produto. */
  soon?: boolean
}

export const showcaseTabs: ShowcaseTab[] = [
  { id: 'resumo', label: 'Resumo', icon: FileText, hasPanel: false },
  { id: 'entrevistas', label: 'Entrevistas', icon: MessagesSquare, hasPanel: false },
  { id: 'codigo', label: 'Código', icon: Braces, hasPanel: true },
  { id: 'carreira', label: 'Carreira', icon: BriefcaseBusiness, hasPanel: false },
  // Sem ícone de marca: esta versão do lucide-react removeu os logos. `Network`
  // é o significante correto para LinkedIn Intelligence (rede profissional).
  { id: 'linkedin', label: 'LinkedIn', icon: Network, hasPanel: false, soon: true },
]

export const showcaseUser = { initials: 'PK' } as const

/* ─── Desafio ───────────────────────────────────────────────────────────── */

export const challenge = {
  eyebrow: 'Desafio',
  title: 'Agrupar Anagramas',
  difficulty: 'Médio',
  description: 'Agrupe as strings que são anagramas umas das outras.',
} as const

/* ─── Código ────────────────────────────────────────────────────────────────
 * Pré-tokenizado como dado, renderizado como spans. Nenhuma biblioteca de
 * highlight entra no bundle e o controle de cor é exato.
 *
 * A indentação vive no texto do primeiro token de cada linha; o `<pre>` a
 * preserva. Os números de linha NÃO estão aqui: vivem numa calha decorativa,
 * fora do elemento `<code>`, senão leitores de tela os recitam.
 */
export type CodeTokenKind = 'keyword' | 'function' | 'string' | 'punctuation'
export type CodeToken = { text: string; kind?: CodeTokenKind }

export const codeSnippet = {
  caption: 'Sua solução',
  language: 'Python',
  /** Descrição para leitores de tela, no lugar da leitura token a token. */
  label:
    'Solução em Python para agrupar anagramas usando um dicionário indexado pelas letras ordenadas de cada string.',
  lines: [
    [
      { text: 'def ', kind: 'keyword' },
      { text: 'groupAnagrams', kind: 'function' },
      { text: '(', kind: 'punctuation' },
      { text: 'strs' },
      { text: '):', kind: 'punctuation' },
    ],
    [
      { text: '    groups ' },
      { text: '= ', kind: 'punctuation' },
      { text: '{}', kind: 'punctuation' },
    ],
    [
      { text: '    for ', kind: 'keyword' },
      { text: 's ' },
      { text: 'in ', kind: 'keyword' },
      { text: 'strs' },
      { text: ':', kind: 'punctuation' },
    ],
    [
      { text: '        key ' },
      { text: '= ', kind: 'punctuation' },
      { text: "''", kind: 'string' },
      { text: '.', kind: 'punctuation' },
      { text: 'join', kind: 'function' },
      { text: '(', kind: 'punctuation' },
      { text: 'sorted', kind: 'function' },
      { text: '(', kind: 'punctuation' },
      { text: 's' },
      { text: '))', kind: 'punctuation' },
    ],
    [
      { text: '        if ', kind: 'keyword' },
      { text: 'key ' },
      { text: 'not in ', kind: 'keyword' },
      { text: 'groups' },
      { text: ':', kind: 'punctuation' },
    ],
    [
      { text: '            groups' },
      { text: '[', kind: 'punctuation' },
      { text: 'key' },
      { text: '] ', kind: 'punctuation' },
      { text: '= ', kind: 'punctuation' },
      { text: '[]', kind: 'punctuation' },
    ],
    [
      { text: '        groups' },
      { text: '[', kind: 'punctuation' },
      { text: 'key' },
      { text: '].', kind: 'punctuation' },
      { text: 'append', kind: 'function' },
      { text: '(', kind: 'punctuation' },
      { text: 's' },
      { text: ')', kind: 'punctuation' },
    ],
    [
      { text: '    return ', kind: 'keyword' },
      { text: 'list', kind: 'function' },
      { text: '(', kind: 'punctuation' },
      { text: 'groups' },
      { text: '.', kind: 'punctuation' },
      { text: 'values', kind: 'function' },
      { text: '())', kind: 'punctuation' },
    ],
  ] satisfies CodeToken[][],
} as const

export const codeResult = {
  status: 'Todos os testes passaram',
  metricLabel: 'Complexidade:',
  metricValue: 'O(n·k log k)',
} as const

/* ─── Observações ───────────────────────────────────────────────────────────
 * Cada item aponta para algo que se vê no código.
 */
export const observations: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Sparkle,
    title: 'Abordagem eficiente',
    description: 'Uso de ordenação para normalizar anagramas.',
  },
  {
    icon: Gauge,
    title: 'Complexidade otimizada',
    description: 'Solução dentro do esperado O(n·k log k).',
  },
  {
    icon: ShieldCheck,
    title: 'Boas práticas',
    description: 'Código limpo, legível e fácil de manter.',
  },
]

export const evidence = {
  title: 'Evidências extraídas',
  chips: [
    'Agrupamento de dados',
    'Pensamento algorítmico',
    'Manipulação de strings',
    'Complexidade de código',
  ],
} as const

/* ─── Atualização do Perfil ─────────────────────────────────────────────────
 * Sem deltas numéricos: seria pontuação inventada. No lugar, o estado da
 * evidência.
 */
export const profileUpdate = {
  label: 'Seu perfil profissional foi atualizado',
  items: [
    { competency: 'Resolução de Problemas', state: 'evidência registrada' },
    { competency: 'Pensamento Algorítmico', state: 'nova observação' },
    { competency: 'Eficiência', state: 'contexto fortalecido' },
  ],
} as const

export const privacyNote =
  'Privado por design. Seus dados e evidências pertencem a você.'
