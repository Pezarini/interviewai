'use client'

import { useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

import { durations, easeOutExpo } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { showcaseTabs } from '@/data/showcase'

/**
 * Barra de abas da janela do produto — tablist WAI-ARIA de verdade.
 *
 * Apenas Código traz painel neste protótipo; as demais são estados visuais não
 * interativos e carregam `aria-disabled`, que as mantém
 * anunciáveis por leitores de tela em vez de escondê-las.
 *
 * As setas pulam abas desabilitadas. Hoje isso as torna inertes — só há um
 * destino —, mas é o comportamento correto no dia em que os outros painéis
 * chegarem, sem tocar na arquitetura.
 */
export function ShowcaseTabs({ panelId }: { panelId: string }) {
  const enabled = showcaseTabs.filter((tab) => tab.hasPanel)
  const [active, setActive] = useState(enabled[0]!.id)
  const listRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()

  const focusTab = (id: string) => {
    setActive(id)
    listRef.current
      ?.querySelector<HTMLButtonElement>(`[data-tab-id="${id}"]`)
      ?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const index = enabled.findIndex((tab) => tab.id === active)
    if (index < 0) return

    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault()
        focusTab(enabled[(index + 1) % enabled.length]!.id)
        break
      case 'ArrowLeft':
        event.preventDefault()
        focusTab(enabled[(index - 1 + enabled.length) % enabled.length]!.id)
        break
      case 'Home':
        event.preventDefault()
        focusTab(enabled[0]!.id)
        break
      case 'End':
        event.preventDefault()
        focusTab(enabled[enabled.length - 1]!.id)
        break
    }
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Áreas da plataforma"
      aria-orientation="horizontal"
      onKeyDown={onKeyDown}
      className="scrollbar-none flex min-w-0 flex-1 items-center gap-1 overflow-x-auto sm:gap-2"
    >
      {showcaseTabs.map((tab) => {
        const selected = tab.id === active
        const Icon = tab.icon
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            data-tab-id={tab.id}
            id={`showcase-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={tab.hasPanel ? panelId : undefined}
            aria-disabled={tab.hasPanel ? undefined : true}
            tabIndex={selected ? 0 : -1}
            onClick={() => tab.hasPanel && setActive(tab.id)}
            className={cn(
              // min-h acima do rótulo: alvo de toque confortável.
              'relative inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm transition-colors duration-150',
              selected ? 'font-medium text-foreground' : 'text-subtle-foreground',
              tab.hasPanel && !selected && 'hover:text-muted-foreground',
              !tab.hasPanel && 'cursor-default'
            )}
          >
            <Icon
              className={cn('h-4 w-4', selected && 'text-primary-soft')}
              aria-hidden
            />
            {tab.label}
            {/* Texto de verdade — indisponibilidade nunca é comunicada só por cor. */}
            {tab.soon && (
              <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium leading-none text-subtle-foreground">
                Em breve
              </span>
            )}
            {/* Elemento COMPARTILHADO: o indicador desliza da aba anterior para
                a nova em vez de sumir e reaparecer. O movimento É a explicação
                do que mudou — um cross-fade obrigaria o olho a deduzir. */}
            {selected && (
              <motion.span
                aria-hidden
                layoutId="showcase-tab-indicator"
                transition={
                  reduce
                    ? { duration: 0 }
                    : { duration: durations.short, ease: easeOutExpo }
                }
                className="absolute inset-x-3 -bottom-2 h-0.5 rounded-full bg-primary"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
