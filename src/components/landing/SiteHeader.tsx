'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Logo } from '@/components/ui/logo'
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll'
import { cn } from '@/lib/utils'
import { BRAND } from '@/lib/brand'
import { navLinks } from '@/data/landing'

/** Deslocamento em px a partir do qual o header adensa. Abaixo disso ele é
 * totalmente transparente — o estado que o protótipo captura (scroll 0). */
const CONDENSE_AT = 8

const FOCUSABLE =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * Header flutuante da landing.
 *
 * Dois estados sobre a MESMA geometria:
 *  - repouso   → pílula totalmente transparente (idêntica ao protótipo);
 *  - adensado  → superfície translúcida, blur, borda hairline e elevação.
 *
 * Só propriedades de superfície animam. Geometria (altura, padding, largura)
 * nunca muda: é isso que separa um header premium de um que "pula" no scroll.
 */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  /**
   * As seções da navegação vivem na landing. Fora dela, uma âncora pura não tem
   * destino — seria um link morto. Enraizar o hash resolve em qualquer rota sem tornar o header
   * consciente de rota para quem o usa.
   */
  const hrefFor = (href: string) =>
    href.startsWith('#') && pathname !== '/' ? `/${href}` : href

  const panelRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useLockBodyScroll(open)

  // Leitura de scroll coalescida por rAF. Um sentinela com IntersectionObserver
  // seria a ferramenta errada aqui: o limiar é menor que sua resolução prática.
  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        setScrolled(window.scrollY > CONDENSE_AT)
        frame = 0
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  const close = useCallback(() => {
    setOpen(false)
    // Devolve o foco ao gatilho — sem isso o teclado fica órfão no topo do doc.
    triggerRef.current?.focus()
  }, [])

  // Escape + focus trap enquanto o painel está aberto.
  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
        return
      }
      if (event.key !== 'Tab') return

      const panel = panelRef.current
      if (!panel) return
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return

      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement

      if (event.shiftKey && active === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    // Move o foco para dentro do painel ao abrir.
    panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()

    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, close])

  return (
    <header className="fixed inset-x-0 top-0 z-50 pt-3 sm:pt-4">
      <a
        href="#conteudo"
        className="sr-only rounded-lg bg-surface px-4 py-2 text-sm font-medium text-foreground focus:not-sr-only focus:absolute focus:left-6 focus:top-6 focus:z-10 focus:border focus:border-border"
      >
        Pular para o conteúdo
      </a>

      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-10">
        <nav
          aria-label="Principal"
          className={cn(
            'relative flex h-14 items-center justify-between gap-6 rounded-2xl px-2 sm:h-16 sm:px-3',
            'border transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ease-out-expo',
            scrolled
              ? 'border-border/70 bg-background/70 shadow-card backdrop-blur-xl'
              : 'border-transparent bg-transparent'
          )}
        >
          <Link
            href="/"
            className="flex items-center rounded-lg"
            aria-label={BRAND.name}
          >
            <Logo size={30} withWordmark />
          </Link>

          {/* Centralizada contra a viewport, não contra a linha flex: três filhos
              de larguras diferentes nunca se centralizam sozinhos. */}
          <ul className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 lg:flex">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={hrefFor(link.href)}
                  className="rounded text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            <Button asChild variant="ghost" size="sm">
              <Link href="/auth/signin">Entrar</Link>
            </Button>
            <Button asChild variant="gradient" className="group rounded-xl">
              <Link href="/auth/signup">
                Começar agora
                <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </Button>
          </div>

          <button
            ref={triggerRef}
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-elevated lg:hidden"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            aria-controls="site-header-menu"
            onClick={() => (open ? close() : setOpen(true))}
          >
            {open ? (
              <X className="h-5 w-5" aria-hidden />
            ) : (
              <Menu className="h-5 w-5" aria-hidden />
            )}
          </button>
        </nav>
      </div>

      {open && (
        <div
          id="site-header-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
          className="fixed inset-x-0 bottom-0 top-[68px] z-40 overflow-y-auto border-t border-border bg-background/95 backdrop-blur-xl sm:top-20 lg:hidden"
        >
          <div className="flex flex-col gap-1 px-6 py-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={hrefFor(link.href)}
                onClick={close}
                className="rounded-lg px-3 py-3 text-base font-medium text-foreground hover:bg-elevated"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-4 flex flex-col gap-3 border-t border-border pt-6">
              <Button asChild variant="outline" size="lg">
                <Link href="/auth/signin" onClick={close}>
                  Entrar
                </Link>
              </Button>
              <Button asChild variant="gradient" size="lg" className="rounded-xl">
                <Link href="/auth/signup" onClick={close}>
                  Começar agora
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
