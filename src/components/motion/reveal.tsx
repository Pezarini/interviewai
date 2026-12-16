'use client'

import { motion, useReducedMotion, type MotionProps } from 'framer-motion'
import { fadeInUp } from '@/lib/motion'
import { cn } from '@/lib/utils'

type RevealProps = {
  children: React.ReactNode
  delay?: number
  className?: string
  amount?: number
} & Omit<MotionProps, 'initial' | 'whileInView' | 'variants' | 'viewport'>

export function Reveal({
  children,
  delay = 0,
  className,
  amount = 0.2,
  ...rest
}: RevealProps) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={cn(className)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
      variants={fadeInUp}
      transition={{ delay }}
      {...rest}
    >
      {children}
    </motion.div>
  )
}
