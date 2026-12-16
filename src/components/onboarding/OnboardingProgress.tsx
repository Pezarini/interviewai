import { cn } from '@/lib/utils'

type OnboardingProgressProps = {
  total: number
  current: number
  className?: string
}

export function OnboardingProgress({ total, current, className }: OnboardingProgressProps) {
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={current}
      aria-label={`Passo ${current} de ${total}`}
      className={cn('flex gap-1.5', className)}
    >
      {Array.from({ length: total }, (_, index) => {
        const reached = index < current
        return (
          <span
            key={index}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-300',
              reached ? 'bg-primary' : 'bg-border/50',
            )}
          />
        )
      })}
    </div>
  )
}
