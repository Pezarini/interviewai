import * as React from 'react'

import { cn } from '@/lib/utils'

type AuthShellProps = {
  children: React.ReactNode
  className?: string
}

export function AuthShell({ children, className }: AuthShellProps) {
  return (
    <div
      className={cn(
        'relative h-dvh overflow-hidden bg-background text-foreground',
        'flex items-center justify-center px-4 py-6 sm:px-6 lg:px-8',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-dots-faint bg-dots-22 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[58%] h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-primary/20 blur-[140px] animate-breathe"
      />
      <div className="relative z-10 w-full max-w-md">{children}</div>
    </div>
  )
}
