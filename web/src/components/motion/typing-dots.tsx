import { cn } from '@/lib/utils'

export function TypingDots({ className }: { className?: string }) {
  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      role="status"
      aria-label="IA digitando"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/70 [animation:typing-dot_1.2s_ease-in-out_infinite]" />
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/70 [animation:typing-dot_1.2s_ease-in-out_infinite_120ms]" />
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/70 [animation:typing-dot_1.2s_ease-in-out_infinite_240ms]" />
    </span>
  )
}
