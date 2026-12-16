import { cn } from '@/lib/utils'
import { AnimatedBar } from '@/components/motion/animated-bar'

export function ScoreBar({
  label,
  value,
  delay = 0,
  className,
}: {
  label: string
  value: number
  delay?: number
  className?: string
}) {
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-sm font-medium text-foreground tabular-nums">
          {clamped}%
        </span>
      </div>
      <AnimatedBar value={clamped} delay={delay} />
    </div>
  )
}
