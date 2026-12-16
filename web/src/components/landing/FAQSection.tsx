import { Container } from '@/components/ui/container'
import { SectionEyebrow } from '@/components/ui/section-eyebrow'
import { SectionHeader } from '@/components/ui/section-header'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Reveal } from '@/components/motion/reveal'
import { faqItems } from '@/data/landing'

export function FAQSection() {
  return (
    <section id="faq" className="py-20 sm:py-24 lg:py-28">
      <Container>
        <Reveal>
          <SectionHeader
            eyebrow={<SectionEyebrow>FAQ</SectionEyebrow>}
            title="Perguntas frequentes."
            description="Tudo que devs sérios costumam perguntar antes de começar."
          />
        </Reveal>

        <Reveal delay={0.1} className="mt-12">
          <Accordion
            type="single"
            collapsible
            className="mx-auto max-w-3xl border-t border-border"
          >
            {faqItems.map((item) => (
              <AccordionItem key={item.q} value={item.q}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent>{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </Container>
    </section>
  )
}
