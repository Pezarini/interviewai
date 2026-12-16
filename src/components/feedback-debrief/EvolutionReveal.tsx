'use client'

import Link from 'next/link'
import { ArrowUpRight, TrendingUp } from 'lucide-react'

import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatDelta } from '@/components/dashboard/StatDelta'
import { Reveal } from '@/components/motion/reveal'
import { cn } from '@/lib/utils'
import type { SessionEvolution } from '@/lib/analytics/derive-readiness'
import { BRAND } from '@/lib/brand'

interface EvolutionRevealProps {
  evolution: SessionEvolution
  className?: string
}

export function EvolutionReveal({ evolution, className }: EvolutionRevealProps) {
  const { delta, weakestTheme, isFirst } = evolution

  return (
    <Reveal>
      <Card tone="surface" className={cn('p-6 space-y-4', className)}>
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-elevated text-primary-soft">
            <TrendingUp className="h-4 w-4" aria-hidden />
          </div>
          <h3 className="text-sm font-semibold text-foreground">O que mudou no seu modelo</h3>
        </div>

        {isFirst ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Esta é a primeira evidência — seu ponto de partida está registrado.
            A próxima entrevista continua a leitura.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-sm text-foreground">
            <span>Leitura desta entrevista</span>
            <StatDelta delta={delta} suffix=" pts" />
            <span className="text-muted-foreground">vs. a entrevista anterior</span>
          </div>
        )}

        {weakestTheme && (
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Próxima observação
            </p>
            <p className="text-sm leading-relaxed text-foreground">
              A {BRAND.name} vai observar{' '}
              <span className="font-semibold">{weakestTheme.theme}</span> (
              {weakestTheme.score}) mais de perto na próxima entrevista.
            </p>
          </div>
        )}

        <Button asChild className="w-full sm:w-auto">
          <Link href="/interview">
            Nova entrevista
            <ArrowUpRight className="ml-1 h-4 w-4" aria-hidden />
          </Link>
        </Button>
      </Card>
    </Reveal>
  )
}
