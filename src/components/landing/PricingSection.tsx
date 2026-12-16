import { Container } from '@/components/ui/container'
import { SectionEyebrow } from '@/components/ui/section-eyebrow'
import { SectionHeader } from '@/components/ui/section-header'
import { GradientText } from '@/components/ui/gradient-text'
import { Reveal } from '@/components/motion/reveal'
import { PricingCard } from './PricingCard'
import { pricingTiers } from '@/data/landing'

export function PricingSection() {
  return (
    <section
      id="precos"
      className="border-t border-border/60 py-20 sm:py-24 lg:py-28"
    >
      <Container size="wide">
        <Reveal>
          <SectionHeader
            eyebrow={<SectionEyebrow>Preços</SectionEyebrow>}
            title={
              <>
                Comece grátis. <GradientText>Evolua sem limites.</GradientText>
              </>
            }
            description="Escolha o plano ideal para o seu momento e evolua de forma contínua."
          />
        </Reveal>

        <Reveal delay={0.15} amount={0.05} className="mt-12">
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
            {pricingTiers.map((tier) => (
              <PricingCard key={tier.id} tier={tier} />
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.3} amount={0.05} className="mt-16 border-t border-border/60 pt-16">
          <></>
        </Reveal>
      </Container>
    </section>
  )
}
