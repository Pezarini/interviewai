import { SiteHeader } from '@/components/landing/SiteHeader'
import { SiteHero } from '@/components/landing/SiteHero'
import { ShowcaseSection } from '@/components/landing/showcase/ShowcaseSection'
import { HowItWorksSection } from '@/components/landing/HowItWorksSection'
import { PricingSection } from '@/components/landing/PricingSection'
import { FAQSection } from '@/components/landing/FAQSection'
import { Footer } from '@/components/landing/Footer'

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      {/* Sem offset aqui: o header é `fixed` e não reserva espaço no fluxo, e o
          `SiteHero` já possui o próprio respiro superior. */}
      <main id="conteudo" tabIndex={-1} className="focus:outline-none">
        <SiteHero />
        <ShowcaseSection />
        <HowItWorksSection />
        <PricingSection />
        <FAQSection />
      </main>
      <Footer />
    </div>
  )
}
