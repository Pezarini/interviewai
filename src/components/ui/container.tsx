import { cn } from '@/lib/utils'

export function Container({
  className,
  size = 'default',
  children,
}: {
  className?: string
  size?: 'default' | 'wide'
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 sm:px-6 lg:px-8',
        size === 'default' ? 'max-w-6xl' : 'max-w-7xl',
        className
      )}
    >
      {children}
    </div>
  )
}
