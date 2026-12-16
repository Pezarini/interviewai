import React from 'react'

interface CardProps {
  children: React.ReactNode
  className?: string
  padding?: 'sm' | 'md' | 'lg'
}

export function Card({ children, className = '', padding = 'md' }: CardProps) {
  const paddingStyles = {
    sm: 'p-3 sm:p-4',
    md: 'p-4 sm:p-6',
    lg: 'p-6 sm:p-8',
  }
  
  return (
    <div
      className={`bg-white/90 rounded-xl border border-slate-200 shadow-sm ${paddingStyles[padding]} ${className}`}
    >
      {children}
    </div>
  )
}

