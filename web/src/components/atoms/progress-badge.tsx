import { cn } from '@/lib/utils'

export function ProgressBadge({
  current,
  total,
  className,
}: {
  current: number
  total: number
  className?: string
}) {
  const pct = total > 0 ? Math.min(100, (current / total) * 100) : 0
  const fmt = (n: number) => String(n).padStart(2, '0')
  return (
    <div className={cn('inline-flex items-center gap-3', className)}>
      <span className="text-xs font-medium text-muted-foreground tabular-nums">
        {fmt(current)} / {fmt(total)}
      </span>
      <div className="relative h-1 w-24 overflow-hidden rounded-full bg-elevated">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
