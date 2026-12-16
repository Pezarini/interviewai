import * as React from 'react'

import { cn } from '@/lib/utils'

const Skeleton = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    aria-hidden
    className={cn(
      'rounded-lg bg-elevated bg-shimmer-gradient bg-[length:200%_100%] animate-shimmer',
      className
    )}
    {...props}
  />
))
Skeleton.displayName = 'Skeleton'

export { Skeleton }
