import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export function TopicChip({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <Badge variant="tag" className={cn('px-3 py-1', className)}>
      {children}
    </Badge>
  )
}
