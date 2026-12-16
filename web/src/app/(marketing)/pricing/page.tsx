import { SiteHeader } from '@/components/landing/SiteHeader'
import { PricingSection } from '@/components/landing/PricingSection'
import { Footer } from '@/components/landing/Footer'
import { BRAND } from '@/lib/brand'

export default function PricingPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground flex flex-col">
      <SiteHeader />
      {/* O header é `fixed` e não reserva espaço no fluxo. Na landing quem paga
          esse offset é o Hero; aqui, o `<main>`. */}
      <main id="conteudo" tabIndex={-1} className="flex-1 pt-24 focus:outline-none">
        {/* `PricingSection` também é seção da landing, onde o `h1` pertence ao
            Hero — então seu título é `h2` e precisa continuar sendo. Aqui ele é
            a página inteira, e uma página sem `h1` é falha de acessibilidade.
            Um `h1` visualmente oculto resolve sem duplicar título na tela. */}
        <h1 className="sr-only">Preços da {BRAND.name}</h1>
        <PricingSection />
      </main>
      <Footer />
    </div>
  )
}
