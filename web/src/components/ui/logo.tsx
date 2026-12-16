import { cn } from '@/lib/utils'
import { BRAND } from '@/lib/brand'

/** Logo em texto: o nome inteiro ou, sem `withWordmark`, o monograma. */
export function Logo({
  size = 32,
  withWordmark = false,
  className,
}: {
  size?: number
  withWordmark?: boolean
  className?: string
}) {
  if (withWordmark) {
    return (
      <span
        className={cn(
          'inline-flex select-none items-center font-semibold tracking-tight text-foreground',
          className,
        )}
        style={{ fontSize: Math.max(16, Math.round(size * 0.7)), lineHeight: 1.2 }}
      >
        {BRAND.name}
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex select-none items-center justify-center font-bold tracking-tight text-primary',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.55) }}
      aria-hidden="true"
    >
      {BRAND.monogram}
    </span>
  )
}
