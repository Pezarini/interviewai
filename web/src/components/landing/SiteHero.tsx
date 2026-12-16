import Link from 'next/link'
import { ArrowUpRight, Play } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Container } from '@/components/ui/container'
import { heroCtas, heroHeadline, heroSubtitle } from '@/data/hero'

/**
 * Bloco editorial de abertura da landing.
 *
 * Coluna única centralizada: headline → subheadline → CTAs.
 *
 * ─── Por que a entrada é CSS, e não framer-motion ────────────────────────────
 *
 * As primitivas `Stagger`/`StaggerItem` renderizam os filhos com `opacity: 0` no
 * HTML servido e só os revelam depois da hidratação. Para a maior parte da
 * página isso é irrelevante; aqui não é: a headline é o provável elemento de
 * LCP, e elemento com opacidade zero não conta como pintado. O LCP passava a
 * esperar o JavaScript.
 *
 * A entrada por CSS produz a MESMA leitura — fade-up escalonado, mesma curva,
 * mesma duração — mas começa no primeiro quadro pintado, sem depender de
 * hidratação. E, de quebra, este componente volta a ser inteiramente estático:
 * nenhuma fronteira de cliente na abertura da página.
 *
 * Reduced motion é atendido pelo kill switch global, que agora zera duração E
 * atraso — o estado final aparece instantaneamente, sem piscar.
 *
 * ─── Medidas, e por que cada uma é o que é ──────────────────────────────────
 *
 * O respiro superior vive aqui, não no `<main>`: o header é `fixed` e não
 * reserva espaço no fluxo, então quem abre a página precisa possuir o próprio
 * offset.
 *
 * Headline e subheadline têm MEDIDAS PRÓPRIAS, não a do container. Uma única
 * largura obriga a escolher entre headline apertada e subheadline larga demais
 * para ler — e a composição perde nos dois lados.
 *
 * O ritmo vertical responde à ALTURA da viewport, do mesmo modo que a
 * tipografia responde à largura. Respiro fixo entrega o showcase visível apenas
 * na altura de referência; num laptop de 900px com barra de navegador o peek
 * desaparece, e some junto o sinal de que existe uma experiência logo abaixo
 *. Só a partir de `lg`: abaixo disso, `vh` oscila quando
 * a barra de URL do mobile recolhe, e o padding pularia durante o scroll.
 *
 * O teto do respiro inferior é baixo de propósito: um vão grande entre os CTAs e
 * a janela do produto separa os dois blocos.
 */
export function SiteHero() {
  return (
    <section className="relative isolate">
      <Container size="wide">
        <div className="mx-auto flex max-w-5xl flex-col items-center pb-14 pt-28 text-center sm:pt-32 lg:pb-[clamp(2.5rem,7.5vh,5rem)] lg:pt-[clamp(6.5rem,14vh,10rem)]">
          {/* Escala fluida (sem saltos entre breakpoints) com tracking de
              display: em corpo grande, o espaçamento padrão abre demais e a
              palavra perde densidade. O leading fecha junto, pelo mesmo motivo. */}
          <h1 className="mx-auto max-w-4xl animate-fade-in-up text-[clamp(2.75rem,5.4vw,4.75rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-foreground max-lg:text-balance lg:leading-[1.02]">
            {heroHeadline.line1}{' '}
            <br className="hidden lg:block" />
            {heroHeadline.line2}{' '}
            <br className="hidden lg:block" />
            <span className="text-hero-gradient">{heroHeadline.line3}</span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl animate-fade-in-up text-lg leading-[1.65] text-muted-foreground [animation-delay:90ms] max-lg:text-balance sm:mt-8 sm:text-xl lg:max-w-none">
            {heroSubtitle.line1}{' '}
            <br className="hidden lg:block" />
            {heroSubtitle.line2}{' '}
            <br className="hidden lg:block" />
            {heroSubtitle.line3.before}
            <span className="text-primary-soft">
              {heroSubtitle.line3.accent}
            </span>
            {heroSubtitle.line3.after}
          </p>

          <div className="mt-11 flex animate-fade-in-up flex-col items-center gap-6 [animation-delay:180ms] sm:mt-14 sm:flex-row sm:gap-8">
            <Button
              asChild
              size="lg"
              variant="gradient"
              className="group h-14 rounded-xl px-8"
            >
              <Link href={heroCtas.primary.href}>
                {heroCtas.primary.label}
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </Button>

            {/* Rótulo e affordance de play vivem num ÚNICO alvo interativo —
                dois alvos adjacentes para a mesma ação quebram o alvo de toque
                e duplicam a parada de teclado. */}
            <Link
              href={heroCtas.secondary.href}
              className="group inline-flex items-center gap-3 rounded-lg py-1 text-base font-medium text-foreground"
            >
              <span className="underline decoration-border-strong decoration-1 underline-offset-[6px] transition-colors duration-150 group-hover:decoration-foreground">
                {heroCtas.secondary.label}
              </span>
              <span
                aria-hidden
                className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-border-strong transition-colors duration-150 group-hover:border-foreground group-hover:bg-elevated"
              >
                <Play className="h-3 w-3 fill-current" />
              </span>
            </Link>
          </div>
        </div>
      </Container>
    </section>
  )
}
