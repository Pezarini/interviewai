import { TypingDots } from '@/components/motion/typing-dots'
import { cn } from '@/lib/utils'
import { BRAND } from '@/lib/brand'

interface TypingIndicatorProps {
  name?: string
  className?: string
}

export function TypingIndicator({
  name = BRAND.name,
  className,
}: TypingIndicatorProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 text-xs text-muted-foreground',
        className,
      )}
    >
      <TypingDots />
      <span>{name} está digitando…</span>
    </div>
  )
}
