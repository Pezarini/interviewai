'use client'

import * as React from 'react'
import { motion, useReducedMotion } from 'framer-motion'

import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { durations, easeOutExpo } from '@/lib/motion'

type AuthCardProps = {
  children: React.ReactNode
  className?: string
}

export function AuthCard({ children, className }: AuthCardProps) {
  const reduce = useReducedMotion()

  const content = (
    <Card
      tone="surface"
      className={cn(
        'relative overflow-hidden p-6 sm:p-7 md:p-8',
        className
      )}
    >
      {children}
    </Card>
  )

  if (reduce) return content

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: durations.long, ease: easeOutExpo }}
    >
      {content}
    </motion.div>
  )
}
