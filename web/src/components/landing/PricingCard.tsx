'use client'

import Link from 'next/link'
import { ArrowRight, Box, Check, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Tier = {
  id: string
  name: string
  tagline: string
  monthly: number
  features: readonly string[]
  cta: { label: string; href: string }
  highlight?: boolean
}

export function PricingCard({ tier }: { tier: Tier }) {
  const Icon = tier.highlight ? Sparkles : Box

  return (
    <div
      className={cn(
        'relative flex h-full flex-col rounded-2xl border bg-surface p-7 sm:p-8 transition-all',
        tier.highlight
          ? 'border-primary/50 shadow-glow-primary'
          : 'border-border'
      )}
    >
      {tier.highlight && (
        <span className="absolute right-6 top-6 inline-flex items-center rounded-full bg-primary px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary-foreground">
          Mais escolhido
        </span>
      )}

      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-elevated text-primary-soft">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>

      <div className="mt-5">
        <h3 className="text-xl font-semibold text-foreground">{tier.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{tier.tagline}</p>
      </div>

      <div className="mt-6 flex items-baseline gap-1">
        <span className="text-sm text-muted-foreground">R$</span>
        <span className="text-5xl font-semibold tracking-tight text-foreground tabular-nums">
          {tier.monthly}
        </span>
        <span className="text-sm text-muted-foreground">/ mês</span>
      </div>

      <ul className="mt-7 flex-1 space-y-3">
        {tier.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-sm">
            <span
              className={cn(
                'mt-0.5 inline-flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full',
                tier.highlight
                  ? 'bg-primary/20 text-primary-soft'
                  : 'bg-elevated text-primary-soft'
              )}
            >
              <Check className="h-3 w-3" aria-hidden="true" />
            </span>
            <span className="text-muted-foreground">{feature}</span>
          </li>
        ))}
      </ul>

      <Button
        asChild
        size="lg"
        variant={tier.highlight ? 'default' : 'secondary'}
        className="mt-8 w-full group"
      >
        <Link href={tier.cta.href}>
          {tier.cta.label}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </Button>
    </div>
  )
}
