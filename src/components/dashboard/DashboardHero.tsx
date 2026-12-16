'use client'

import Link from 'next/link'
import { Flame, History } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { timeOfDayGreeting } from '@/lib/format/greeting'
import { BRAND } from '@/lib/brand'

interface DashboardHeroProps {
  name: string
  streak: { current: number; best: number }
  className?: string
}

export function DashboardHero({ name, streak, className }: DashboardHeroProps) {
  const greeting = timeOfDayGreeting()

  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-3xl border border-border bg-surface bg-hero-aurora p-6 sm:p-8',
        className,
      )}
    >
      <div className="relative flex items-start justify-between gap-6">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {greeting}, {name}!{' '}
              <span aria-hidden className="inline-block">
                👋
              </span>
            </h1>
            {streak.current > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary-soft ring-1 ring-primary/20">
                <Flame className="h-3 w-3" aria-hidden />
                {streak.current} {streak.current === 1 ? 'dia' : 'dias'}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Continuamos de onde paramos. Cada entrevista refina o que a {BRAND.name} entende sobre você.
          </p>
        </div>

        <Button variant="secondary" size="sm" className="mt-1 shrink-0" asChild>
          <Link href="/history">
            <History className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Ver linha do tempo</span>
          </Link>
        </Button>
      </div>
    </section>
  )
}
