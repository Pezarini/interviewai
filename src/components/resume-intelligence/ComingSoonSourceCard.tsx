'use client'

import type { LucideIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'

interface ComingSoonSourceCardProps {
  icon: LucideIcon
  label: string
  description: string
}

/**
 * Fonte futura de evidências (LinkedIn, GitHub, Portfólio). Sem implementação
 * funcional — apenas comunica a evolução do ecossistema.
 */
export function ComingSoonSourceCard({
  icon: Icon,
  label,
  description,
}: ComingSoonSourceCardProps) {
  return (
    <div
      aria-disabled
      className="flex items-start gap-3 rounded-2xl border border-border bg-surface/40 p-4 opacity-60"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-elevated text-muted-foreground">
        <Icon className="h-4.5 w-4.5" aria-hidden />
      </div>
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-foreground">{label}</p>
          <Badge variant="default">Em breve</Badge>
        </div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}
