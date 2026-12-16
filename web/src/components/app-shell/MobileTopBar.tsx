'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Plus } from 'lucide-react'

import { Logo } from '@/components/ui/logo'
import { cn } from '@/lib/utils'
import { BRAND } from '@/lib/brand'

interface MobileTopBarProps {
  onOpenMenu: () => void
  menuOpen?: boolean
}

export function MobileTopBar({ onOpenMenu, menuOpen = false }: MobileTopBarProps) {
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const inInterview = pathname.startsWith('/interview')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'md:hidden sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-colors duration-200',
        scrolled
          ? 'border-b border-border/80 bg-background/90 backdrop-blur-xl'
          : 'border-b border-transparent bg-background/60 backdrop-blur-md'
      )}
    >
      <div className="flex h-14 items-center justify-between px-4">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Abrir menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-sidebar"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-elevated/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>

        <Link
          href="/dashboard"
          aria-label={BRAND.name}
          className="inline-flex items-center"
        >
          <Logo withWordmark size={22} />
        </Link>

        {!inInterview && (
          <Link
            href="/interview"
            aria-label="Iniciar nova entrevista"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow-soft transition-all hover:bg-primary-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Plus className="h-[18px] w-[18px]" aria-hidden />
          </Link>
        )}
      </div>
    </header>
  )
}
