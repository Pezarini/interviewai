import { Logo } from '@/components/ui/logo'
import { cn } from '@/lib/utils'

type LogoOrbProps = {
  size?: number
  className?: string
}

export function LogoOrb({ size = 80, className }: LogoOrbProps) {
  const container = Math.round(size * 1.8)

  return (
    <div
      className={cn('relative mx-auto flex items-center justify-center', className)}
      style={{ width: container, height: container }}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 rounded-full bg-primary/30 blur-[60px] animate-breathe"
        aria-hidden="true"
      />
      <div
        className="absolute inset-[-14px] rounded-full border border-primary/15"
        aria-hidden="true"
      />
      <div
        className="absolute inset-[6px] rounded-full border border-primary/10"
        aria-hidden="true"
      />
      <div className="relative z-10 flex items-center justify-center rounded-full bg-elevated/80 p-4 shadow-glow-primary">
        <Logo size={size} />
      </div>
    </div>
  )
}
