import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-elevated text-muted-foreground border border-border',
        primary:
          'bg-primary/15 text-primary-soft border border-primary/30',
        success:
          'bg-success/15 text-success border border-success/30',
        warning:
          'bg-warning/15 text-warning border border-warning/30',
        danger:
          'bg-danger/15 text-danger border border-danger/30',
        beta: 'bg-elevated text-subtle-foreground border border-border',
        tag: 'bg-elevated text-muted-foreground border border-border',
      },
    },
    defaultVariants: { variant: 'default' },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
