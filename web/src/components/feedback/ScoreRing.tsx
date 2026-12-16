'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { scoreHex } from './scoreColors'

interface ScoreRingProps {
  score: number
  size?: number
}

/**
 * The single dominant visual of the feedback screen: a circular gauge that
 * draws itself in. Deliberately not a chart — one number, earned.
 */
export function ScoreRing({ score, size = 168 }: ScoreRingProps) {
  const stroke = 12
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.min(Math.max(score, 0), 100)
  const color = scoreHex(clamped)

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - clamped / 100) }}
          transition={{ duration: 1.1, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-4xl font-semibold text-slate-900"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.4 }}
        >
          {clamped}
        </motion.span>
        <span className="text-xs uppercase tracking-[0.16em] text-slate-400">
          de 100
        </span>
      </div>
    </div>
  )
}
