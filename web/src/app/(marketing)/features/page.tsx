import { SiteHeader } from '@/components/landing/SiteHeader'
import { Footer } from '@/components/landing/Footer'
import { Container } from '@/components/ui/container'
import { SectionEyebrow } from '@/components/ui/section-eyebrow'
import { SectionHeader } from '@/components/ui/section-header'
import { Card } from '@/components/ui/card'
import { BRAND } from '@/lib/brand'

const features = [
  {
    icon: '🎤',
    title: 'Entrevistas de voz e texto',
    description: 'Faça entrevistas por voz ou texto e receba uma leitura detalhada de cada resposta.',
  },
  {
    icon: '🧭',
    title: 'Perfil adaptativo',
    description: 'Perguntas geradas considerando sua área, senioridade, idioma e objetivo profissional.',
  },
  {
    icon: '📈',
    title: 'Memória completa',
    description: 'Acompanhe sua evolução com uma linha do tempo de entrevistas e feedbacks comparativos.',
  },
  {
    icon: '✅',
    title: 'Leitura orientada à ação',
    description: 'Receba recomendações claras sobre o que observar e como evoluir a cada resposta.',
  },
  {
    icon: '🏋️‍♂️',
    title: 'Modo treino',
    description: 'Pratique pontos específicos de forma direcionada, uma dimensão por vez.',
  },
  {
    icon: '💼',
    title: 'Preparação para vagas reais',
    description: `Use a ${BRAND.name} como seu laboratório pessoal antes de falar com recrutadores.`,
  },
]

export default function FeaturesPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground flex flex-col">
      <SiteHeader />
      {/* O header é `fixed` e não reserva espaço no fluxo. Na landing quem paga
          esse offset é o Hero; aqui, o `<main>`. */}
      <main
        id="conteudo"
        tabIndex={-1}
        className="flex-1 py-20 pt-32 focus:outline-none sm:py-24 sm:pt-36 lg:py-28 lg:pt-40"
      >
        <Container size="wide" className="space-y-12">
          <SectionHeader
            as="h1"
            eyebrow={<SectionEyebrow>Recursos</SectionEyebrow>}
            title={`Recursos da ${BRAND.name}`}
            description={`Tudo o que a ${BRAND.name} usa — começando pelas entrevistas — para construir um entendimento contínuo sobre você.`}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {features.map(({ icon, title, description }) => (
              <Card key={title} className="flex flex-col gap-3 p-5 sm:p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-elevated text-xl">
                  {icon}
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-foreground">{title}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground">{description}</p>
              </Card>
            ))}
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  )
}
