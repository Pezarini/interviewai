import { cn } from '@/lib/utils'

export function StepCard({
  index,
  title,
  description,
  children,
  className,
}: {
  index: string
  title: string
  description: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex h-full flex-col gap-5 rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-card',
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-primary/30 bg-primary/15 px-2 text-sm font-semibold text-primary-soft tabular-nums">
          {index}
        </span>
        <h3 className="text-lg font-semibold tracking-tight text-foreground">
          {title}
        </h3>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      <div className="mt-auto">{children}</div>
    </div>
  )
}
