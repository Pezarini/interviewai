import * as React from 'react'

import { cn } from '@/lib/utils'

type DividerProps = {
  children?: React.ReactNode
  className?: string
}

export function Divider({ children, className }: DividerProps) {
  if (!children) {
    return (
      <div
        role="separator"
        className={cn('h-px w-full bg-border', className)}
      />
    )
  }

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      className={cn('flex items-center gap-3', className)}
    >
      <span className="h-px flex-1 bg-border" />
      <span className="text-xs text-subtle-foreground">{children}</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}
