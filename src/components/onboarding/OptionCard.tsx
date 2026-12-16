'use client'

import * as React from 'react'
import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

type OptionCardProps = {
  selected: boolean
  onSelect: () => void
  icon?: React.ReactNode
  title: string
  description?: string
  badge?: string
  layout?: 'stacked' | 'compact'
  className?: string
  ariaLabel?: string
}

export function OptionCard({
  selected,
  onSelect,
  icon,
  title,
  description,
  badge,
  layout = 'stacked',
  className,
  ariaLabel,
}: OptionCardProps) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      onSelect()
    }
  }

  return (
    <div
      role="radio"
      tabIndex={0}
      aria-checked={selected}
      aria-label={ariaLabel ?? title}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      className={cn(
        'group relative cursor-pointer rounded-xl border bg-surface p-5 text-left transition-all',
        'hover:border-border-strong hover:-translate-y-0.5',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-elevated',
        selected ? 'border-primary shadow-glow-primary' : 'border-border',
        layout === 'compact' && 'p-4',
        className,
      )}
    >
      {selected && (
        <div className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary">
          <Check className="h-3 w-3 text-primary-foreground" />
        </div>
      )}

      {badge && (
        <span className="absolute right-3 top-3 rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-soft">
          {badge}
        </span>
      )}

      {layout === 'stacked' ? (
        <div className="flex flex-col gap-3">
          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary-soft">
              {icon}
            </div>
          )}
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">{title}</p>
            {description && (
              <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          {icon && (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary-soft">
              {icon}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">{title}</p>
            {description && (
              <p className="truncate text-xs text-muted-foreground">{description}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
