import { cn } from '@/lib/utils'

export function GradientText({
  children,
  className,
  as: Tag = 'span',
}: {
  children: React.ReactNode
  className?: string
  as?: keyof JSX.IntrinsicElements
}) {
  return (
    <Tag className={cn('text-brand-gradient', className)}>{children}</Tag>
  )
}
