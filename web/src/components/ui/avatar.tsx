import * as React from 'react'

import { cn } from '@/lib/utils'

type AvatarSize = 'sm' | 'md' | 'lg'

const sizeClasses: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
}

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string
  size?: AvatarSize
  src?: string | null
}

function getInitials(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '?'
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ name, size = 'md', src, className, ...props }, ref) => {
    const initials = React.useMemo(() => getInitials(name), [name])

    return (
      <div
        ref={ref}
        role="img"
        aria-label={name}
        className={cn(
          'relative inline-flex items-center justify-center overflow-hidden rounded-full bg-brand-gradient font-medium text-primary-foreground shadow-inner-border',
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={name} className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden>{initials}</span>
        )}
      </div>
    )
  }
)
Avatar.displayName = 'Avatar'

export { Avatar }
