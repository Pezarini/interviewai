'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { fadeInUp, staggerContainer } from '@/lib/motion'
import { cn } from '@/lib/utils'

export function Stagger({
  children,
  className,
  delayChildren = 0,
  staggerChildren = 0.06,
  amount = 0.15,
  role,
}: {
  children: React.ReactNode
  className?: string
  delayChildren?: number
  staggerChildren?: number
  amount?: number
  /** Preserva a semântica quando o wrapper substitui um `<ul>`/`<ol>`. Sem
   *  isto, envolver uma lista em motion troca "lista, 3 itens" por nada. */
  role?: React.AriaRole
}) {
  const reduce = useReducedMotion()
  if (reduce)
    return (
      <div className={className} role={role}>
        {children}
      </div>
    )
  return (
    <motion.div
      className={cn(className)}
      role={role}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
      variants={staggerContainer(delayChildren, staggerChildren)}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
  role,
}: {
  children: React.ReactNode
  className?: string
  /** Par do `role` do `Stagger` — ver ali. */
  role?: React.AriaRole
}) {
  const reduce = useReducedMotion()
  if (reduce)
    return (
      <div className={className} role={role}>
        {children}
      </div>
    )
  return (
    <motion.div className={cn(className)} role={role} variants={fadeInUp}>
      {children}
    </motion.div>
  )
}
