'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

export function AnimatedBar({
  value,
  className,
  trackClassName,
  delay = 0,
}: {
  value: number
  className?: string
  trackClassName?: string
  delay?: number
}) {
  const reduce = useReducedMotion()
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div
      className={cn(
        'relative h-1.5 w-full overflow-hidden rounded-full bg-elevated',
        trackClassName
      )}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={cn('h-full rounded-full bg-primary', className)}
        initial={{ width: reduce ? `${clamped}%` : 0 }}
        whileInView={{ width: `${clamped}%` }}
        transition={{
          duration: reduce ? 0 : 1,
          delay,
          ease: [0.16, 1, 0.3, 1],
        }}
        viewport={{ once: true, amount: 0.4 }}
      />
    </div>
  )
}
