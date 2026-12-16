import { cn } from '@/lib/utils'

export function SectionEyebrow({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium uppercase tracking-wider text-muted-foreground',
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-primary-soft" />
      {children}
    </span>
  )
}
