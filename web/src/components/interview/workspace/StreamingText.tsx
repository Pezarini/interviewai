'use client'

import { useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

import { cn } from '@/lib/utils'

interface StreamingTextProps {
  text: string
  /** chars per tick */
  speed?: number
  /** ms between ticks */
  intervalMs?: number
  onDone?: () => void
  className?: string
}

export function StreamingText({
  text,
  speed = 2,
  intervalMs = 24,
  onDone,
  className,
}: StreamingTextProps) {
  const reduce = useReducedMotion()
  const [revealed, setRevealed] = useState(() => (reduce ? text.length : 0))

  useEffect(() => {
    if (reduce) {
      setRevealed(text.length)
      onDone?.()
      return
    }

    setRevealed(0)
    if (!text) {
      onDone?.()
      return
    }

    const id = window.setInterval(() => {
      setRevealed((prev) => {
        const next = Math.min(text.length, prev + speed)
        if (next >= text.length) {
          window.clearInterval(id)
          onDone?.()
        }
        return next
      })
    }, intervalMs)

    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, reduce])

  const showCaret = !reduce && revealed < text.length

  return (
    <span className={cn('whitespace-pre-wrap', className)}>
      {text.slice(0, revealed)}
      {showCaret && (
        <span
          aria-hidden
          className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-[2px] bg-primary-soft animate-pulse-soft"
        />
      )}
    </span>
  )
}
