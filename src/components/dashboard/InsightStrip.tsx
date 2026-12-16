import { Sparkles } from 'lucide-react'

import { cn } from '@/lib/utils'

interface InsightStripProps {
  text: string
  className?: string
}

export function InsightStrip({ text, className }: InsightStripProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-4',
        className
      )}
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-elevated text-primary-soft">
        <Sparkles className="h-4 w-4" aria-hidden />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Observação do dia
        </p>
        <p className="mt-0.5 text-sm text-foreground">{text}</p>
      </div>
    </div>
  )
}
