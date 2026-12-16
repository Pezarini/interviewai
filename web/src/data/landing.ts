import type { LucideIcon } from 'lucide-react'
import { Rocket, Sparkles, Target, TrendingUp } from 'lucide-react'
import { BRAND } from '@/lib/brand'

/**
 * Copy das seções da landing que sobreviveram à reconstrução da abertura.
 *
 * A copy do Hero vive em `data/hero.ts` e a do showcase em `data/showcase.ts`.
 * Aqui ficou o que serve HowItWorks, Pricing, FAQ e Footer.
 */

/**
 * Apenas destinos que EXISTEM na landing.
 *
 * `#produto` e `#recursos` foram removidos: a seção que os ancorava
 * (BuiltForDevsSection) foi apagada no commit 19ac8a5 e os links ficaram
 * órfãos — o header publicava dois links mortos desde então.
 *
 * O protótipo prevê cinco itens (Recursos · Para quem · Como funciona ·
 * Preços · Sobre). Os dois ausentes dependem de seções que ainda não existem;
 * entram quando a landing completa for construída.
 *
 * Fora da landing, o `SiteHeader` enraíza estes hashes para `/#...`.
 */
export const navLinks = [
  { label: 'Como funciona', href: '#como-funciona' },
  { label: 'Preços', href: '#precos' },
  { label: 'FAQ', href: '#faq' },
] as const

export const howItWorksSteps = [
  {
    index: '01',
    title: 'Comece pelo seu contexto',
    description:
      `Informe sua área, stack e senioridade. A ${BRAND.name} começa a leitura a partir do seu perfil.`,
  },
  {
    index: '02',
    title: 'Responda entrevistas reais',
    description:
      `A ${BRAND.name} conduz a entrevista com perguntas progressivas e contexto realista — cada resposta vira evidência.`,
  },
  {
    index: '03',
    title: 'Acompanhe seu entendimento evoluir',
    description:
      `Você recebe uma leitura por dimensão, e a ${BRAND.name} refina o entendimento sobre você a cada sessão.`,
  },
] as const

export const howItWorksOutcomes: {
  icon: LucideIcon
  title: string
  description: string
}[] = [
  {
    icon: Target,
    title: 'Mais confiança',
    description: 'Chegue mais preparado para os processos reais.',
  },
  {
    icon: TrendingUp,
    title: 'Evolução mensurável',
    description: 'Acompanhe seu entendimento evoluir com evidências claras.',
  },
  {
    icon: Sparkles,
    title: 'Leitura que entende engenheiros',
    description: 'Observações técnicas, justas e alinhadas ao mercado.',
  },
  {
    icon: Rocket,
    title: 'Mais chances de ofertas',
    description: 'Evolua de forma consistente e destaque-se.',
  },
]

export const pricingTiers = [
  {
    id: 'free',
    name: 'Gratuito',
    tagline: 'Para começar hoje mesmo.',
    monthly: 0,
    features: [
      '2 entrevistas por mês',
      'Leitura básica por entrevista',
      'Linha do tempo de 30 dias',
      'Prática limitada',
      'Perguntas técnicas e comportamentais',
      'Comunidade de engenheiros',
    ],
    cta: { label: 'Começar grátis', href: '/auth/signup' },
    highlight: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Para acelerar sua evolução.',
    monthly: 39,
    features: [
      'Entrevistas ilimitadas',
      'Leitura aprofundada por entrevista',
      'Memória completa da sua evolução',
      'Próximas evidências personalizadas',
      'Leituras detalhadas e exportáveis',
      'Recomendações baseadas nas suas lacunas',
      'Modo foco: entrevistas direcionadas',
      'Suporte prioritário',
    ],
    cta: { label: 'Assinar Pro', href: '/auth/signup?plan=pro' },
    highlight: true,
  },
] as const

export const faqItems = [
  {
    q: `Quanto custa a ${BRAND.name}?`,
    a: 'O plano gratuito é zero — sem cartão de crédito. O plano Pro custa R$ 39/mês (ou R$ 31/mês no anual). Você pode cancelar a qualquer momento.',
  },
  {
    q: `Como a ${BRAND.name} lê minhas respostas?`,
    a: 'Cada resposta é lida em quatro dimensões — Clareza, Profundidade, Trade-offs e Senioridade — com rubricas técnicas calibradas por engenheiros sêniores. A leitura é determinística: a mesma resposta não gera leituras diferentes.',
  },
  {
    q: 'Posso praticar entrevistas comportamentais?',
    a: `Sim. Você escolhe Técnica, Comportamental ou ambas no onboarding. A ${BRAND.name} adapta cenários, perguntas e dimensões de leitura ao tipo.`,
  },
  {
    q: `A ${BRAND.name} repete perguntas ou cria cenários reais?`,
    a: 'Cenários são gerados a partir de um catálogo curado de tópicos e ângulos por senioridade. Cada entrevista monta um plano único — você não repete perguntas se voltar.',
  },
  {
    q: 'Os dados ficam guardados?',
    a: 'Apenas para você ver sua linha do tempo e evolução. Não compartilhamos suas respostas com terceiros nem usamos para treinar modelos externos.',
  },
  {
    q: 'Funciona em mobile?',
    a: 'Sim. Toda a experiência é responsiva e otimizada para telas pequenas — incluindo o workspace de entrevista.',
  },
] as const

/**
 * `Recursos` aponta para `/features`, que existe como rota — não para uma
 * âncora. Os destinos ainda marcados com `#` dependem de páginas que não foram
 * construídas; ficam fora do escopo da abertura e entram com a landing completa.
 */
export const footerNav = {
  Produto: [
    { label: 'Como funciona', href: '#como-funciona' },
    { label: 'Recursos', href: '/features' },
    { label: 'Preços', href: '#precos' },
  ],
  Recursos: [{ label: 'FAQ', href: '#faq' }],
} as const
