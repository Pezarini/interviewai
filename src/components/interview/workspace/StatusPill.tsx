import { cn } from '@/lib/utils'

export function StatusPill({
  label = 'Entrevista ativa',
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 text-xs font-medium text-muted-foreground',
        className,
      )}
    >
      <span className="relative inline-flex h-2 w-2">
        <span className="absolute inset-0 rounded-full bg-success/40 animate-pulse-soft" />
        <span className="absolute inset-[1px] rounded-full bg-success" />
      </span>
      {label}
    </span>
  )
}
