'use client'

import { Clock } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'
import { formatElapsed } from '@/lib/interview/selectors'

interface LiveClockProps {
  startedAt: string
  paused?: boolean
  accumulatedPauseMs?: number
  className?: string
}

export function LiveClock({
  startedAt,
  paused = false,
  accumulatedPauseMs = 0,
  className,
}: LiveClockProps) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (paused) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [paused])

  const startMs = new Date(startedAt).getTime()
  const baseElapsed = paused
    ? Math.max(0, (Date.now() - accumulatedPauseMs - startMs))
    : Math.max(0, now - accumulatedPauseMs - startMs)

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-sm tabular-nums text-muted-foreground',
        className,
      )}
      aria-label="Tempo decorrido"
    >
      <Clock className="h-3.5 w-3.5" aria-hidden />
      {formatElapsed(baseElapsed)}
    </span>
  )
}
