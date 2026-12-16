'use client'

import { useEffect, useRef, useState } from 'react'

/** Deslocamento máximo, em px, do grupo de luz ao longo de toda a travessia da
 *  viewport. Pequeno de propósito: estabelece a relação de profundidade entre a
 *  luz distante e o produto próximo, e nada além disso. */
const SCROLL_RANGE = 26

/** Deslocamento máximo pelo ponteiro. Menor que o do scroll — a sala responde,
 *  não persegue o cursor. */
const POINTER_RANGE = 14

/** Amortecimento por quadro. Baixo o bastante para a luz sempre CHEGAR depois
 *  do cursor: é o atraso que faz parecer massa, e não um elemento colado. */
const DAMPING = 0.065

/** Abaixo disto não vale reescrever o transform — evita recompor sem motivo. */
const SETTLED = 0.05

/**
 * O palco da atmosfera: decide QUANDO a luz se move e QUANTO.
 *
 * Único componente de cliente da atmosfera. Os filhos continuam renderizados no
 * servidor e apenas passam por aqui — o SVG da placa não entra no bundle.
 *
 * ─── Três responsabilidades ─────────────────────────────────────────────────
 *
 * 1. PORTÃO DE VISIBILIDADE. Fora de vista, todo o ambiente para
 *    (`animation-play-state: paused` via `data-ambient`). Loop ambiente rodando
 *    numa seção que ninguém está vendo é bateria queimada sem contrapartida.
 *
 * 2. PARALLAX DE SCROLL. Um deslocamento pequeno e limitado: a luz distante
 *    anda menos que o produto próximo, e é só disso que profundidade precisa.
 *    Sem scroll-jacking e sem pinning.
 *
 * 3. PARALLAX DE PONTEIRO. Só em viewport grande com ponteiro fino. A amplitude
 *    é pequena o suficiente para o visitante sentir que a sala está viva sem
 *    conseguir dizer por quê. Em toque, nunca existe.
 *
 * ─── O que este componente NÃO move ─────────────────────────────────────────
 *
 * A sombra de contato (L7) fica FORA daqui, e isso é deliberado: ela marca onde
 * a moldura toca a luz. Se ela se deslocasse junto, o produto descolaria da cena
 * no primeiro pixel de scroll — desfazendo exatamente o que a composição
 * estática resolveu. Vinheta, grão e amortecedores também ficam parados: são
 * moldura, não cena.
 *
 * ─── Reduced motion ─────────────────────────────────────────────────────────
 *
 * O kill switch CSS global neutraliza as animações de ambiente, mas NÃO alcança
 * um transform escrito por JavaScript. Por isso a checagem explícita abaixo: sob
 * `reduce`, o rAF nunca começa e nenhum listener é registrado.
 */
export function AtmosphereStage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { rootMargin: '15% 0px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const node = ref.current
    if (!node || !inView) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const usePointer = window.matchMedia(
      '(min-width: 1024px) and (pointer: fine)'
    ).matches

    let x = 0
    let y = 0
    let pointerX = 0
    let pointerY = 0
    let frame = 0

    const onPointerMove = (event: PointerEvent) => {
      pointerX = (event.clientX / window.innerWidth - 0.5) * 2
      pointerY = (event.clientY / window.innerHeight - 0.5) * 2
    }

    const tick = () => {
      const rect = node.getBoundingClientRect()
      // Progresso do centro do palco cruzando a viewport, normalizado em -1..1.
      const progress = Math.max(
        -1,
        Math.min(
          1,
          (rect.top + rect.height / 2 - window.innerHeight / 2) /
            window.innerHeight
        )
      )

      const targetX = usePointer ? pointerX * POINTER_RANGE : 0
      const targetY =
        progress * SCROLL_RANGE +
        (usePointer ? pointerY * POINTER_RANGE * 0.5 : 0)

      if (
        Math.abs(targetX - x) > SETTLED ||
        Math.abs(targetY - y) > SETTLED
      ) {
        x += (targetX - x) * DAMPING
        y += (targetY - y) * DAMPING
        node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
      }

      frame = requestAnimationFrame(tick)
    }

    if (usePointer) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onPointerMove)
      node.style.transform = ''
    }
  }, [inView])

  return (
    <div
      ref={ref}
      data-ambient={inView ? 'on' : 'off'}
      className="group/atmos absolute inset-0"
    >
      {children}
    </div>
  )
}
