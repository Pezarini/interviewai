'use client'

import { Pause, Play, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { StatusPill } from './StatusPill'
import { LiveClock } from './LiveClock'

interface WorkspaceTopBarProps {
  title: string
  /** Optional badge text shown next to the title (e.g. "Sênior · Backend").
   *  Renders nothing when falsy. */
  badge?: string | null
  startedAt: string
  paused?: boolean
  accumulatedPauseMs?: number
  onPauseToggle?: () => void
  onEnd?: () => void
  endLoading?: boolean
  className?: string
}

export function WorkspaceTopBar({
  title,
  badge,
  startedAt,
  paused = false,
  accumulatedPauseMs = 0,
  onPauseToggle,
  onEnd,
  endLoading = false,
  className,
}: WorkspaceTopBarProps) {
  return (
    <header
      className={cn(
        'flex w-full flex-col gap-3 border-b border-border bg-background/80 px-4 py-3 backdrop-blur',
        'md:flex-row md:items-center md:gap-6 md:px-6',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-4 min-w-0">
        <StatusPill label={paused ? 'Entrevista pausada' : 'Entrevista ativa'} />
        <LiveClock
          startedAt={startedAt}
          paused={paused}
          accumulatedPauseMs={accumulatedPauseMs}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
        <h1 className="truncate text-lg font-semibold text-foreground min-w-0">
          {title}
        </h1>
        {badge && (
          <Badge variant="default" className="shrink-0">
            {badge}
          </Badge>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onPauseToggle && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onPauseToggle}
            aria-pressed={paused}
          >
            {paused ? (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden /> Retomar
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden /> Pausar
              </>
            )}
          </Button>
        )}
        {onEnd && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onEnd}
            disabled={endLoading}
            className="border-danger/40 text-danger hover:border-danger hover:bg-danger/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            {endLoading ? 'Encerrando…' : 'Encerrar entrevista'}
          </Button>
        )}
      </div>
    </header>
  )
}
