'use client'

import { useId, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { AnimatedCounter } from '@/components/motion/animated-counter'

const sizeConfig = {
  sm: { box: 72, stroke: 6, label: 'text-[10px]', value: 'text-lg' },
  md: { box: 112, stroke: 8, label: 'text-xs', value: 'text-2xl' },
  lg: { box: 160, stroke: 10, label: 'text-sm', value: 'text-4xl' },
} as const

export function ScoreRing({
  value,
  label,
  size = 'md',
  animated = true,
  className,
  centerContent,
}: {
  value: number
  label?: string
  size?: keyof typeof sizeConfig
  animated?: boolean
  className?: string
  /** Substitui o contador numérico central (ex.: rótulo qualitativo). */
  centerContent?: ReactNode
}) {
  const reduce = useReducedMotion()
  const gradientId = useId()
  const { box, stroke, label: labelClass, value: valueClass } = sizeConfig[size]
  const clamped = Math.max(0, Math.min(100, value))
  const radius = (box - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - clamped / 100)

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: box, height: box }}
    >
      <svg width={box} height={box} className="-rotate-90">
        <defs>
          <linearGradient
            id={`${gradientId}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            {/* Ver logo.tsx: `var()` só vale em `style`, nunca em atributo SVG. */}
            <stop offset="0%" style={{ stopColor: 'hsl(var(--primary-soft))' }} />
            <stop offset="100%" style={{ stopColor: 'hsl(var(--primary))' }} />
          </linearGradient>
        </defs>
        <circle
          cx={box / 2}
          cy={box / 2}
          r={radius}
          stroke="hsl(var(--elevated))"
          strokeWidth={stroke}
          fill="none"
        />
        <motion.circle
          cx={box / 2}
          cy={box / 2}
          r={radius}
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          initial={{
            strokeDashoffset: reduce || !animated ? offset : circumference,
          }}
          whileInView={{ strokeDashoffset: offset }}
          transition={{ duration: reduce ? 0 : 1.4, ease: [0.16, 1, 0.3, 1] }}
          viewport={{ once: true, amount: 0.5 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {centerContent ?? (
          <>
            <span className={cn('font-semibold text-foreground', valueClass)}>
              {animated && !reduce ? <AnimatedCounter value={clamped} /> : clamped}
            </span>
            {label && (
              <span className={cn('mt-0.5 text-muted-foreground', labelClass)}>
                {label}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  )
}
