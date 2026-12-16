import { Container } from '@/components/ui/container'
import { showcaseHeading } from '@/data/showcase'
import { HeroAtmosphere } from './HeroAtmosphere'
import { ProductWindow } from './ProductWindow'
import { ProfileUpdateBar } from './ProfileUpdateBar'
import { PrivacyNote } from './PrivacyNote'

/**
 * Showcase do Hero — a evidência da própria página.
 *
 * A tese do produto é evidência acima de suposição; uma página que ALEGA rigor
 * sem mostrar nada se contradiz. Este bloco é a landing praticando o que o
 * produto prega.
 *
 * Composição: janela do produto → barra de atualização (irmã, transbordando a
 * moldura) → nota de privacidade. Promessa → prova → consequência → posse.
 *
 * Server Component: só a tablist cruza a fronteira de cliente.
 *
 * A moldura é mais estreita que o header de propósito — header largo, showcase
 * contido. O contraste faz parte da composição e não deve ser "corrigido".
 */
export function ShowcaseSection() {
  return (
    <section id="showcase" className="relative isolate pb-20 lg:pb-28">
      <HeroAtmosphere />

      {/* Dá nome acessível à seção sem custo visual. */}
      <h2 className="sr-only">{showcaseHeading}</h2>

      <Container size="wide">
        <div className="mx-auto max-w-6xl">
          {/* Uma única subida contida. Entrada por CSS, e não por framer-motion,
              pelo mesmo motivo da headline: a moldura ocupa metade da dobra, e
              `whileInView` a manteria em opacidade zero até a hidratação. O
              atraso a coloca logo depois dos CTAs, para a abertura ler como uma
              revelação e não como quatro coisas surgindo juntas. */}
          <div className="animate-fade-in-up [animation-delay:260ms]">
            <ProductWindow />
          </div>
          <ProfileUpdateBar />
          <PrivacyNote />
        </div>
      </Container>
    </section>
  )
}
