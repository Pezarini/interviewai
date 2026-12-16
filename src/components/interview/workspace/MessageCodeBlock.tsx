import { Code2 } from 'lucide-react'

import { cn } from '@/lib/utils'

interface MessageCodeBlockProps {
  language?: string
  code: string
  className?: string
}

export function MessageCodeBlock({
  language,
  code,
  className,
}: MessageCodeBlockProps) {
  return (
    <figure
      className={cn(
        'overflow-hidden rounded-xl border border-border bg-background/60',
        className,
      )}
    >
      <figcaption className="flex items-center justify-between gap-2 border-b border-border bg-elevated/60 px-3 py-1.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          <Code2 className="h-3 w-3" aria-hidden />
          {language || 'código'}
        </span>
      </figcaption>
      <pre className="max-h-72 overflow-auto px-3 py-2.5 text-xs leading-relaxed text-foreground">
        <code className="font-mono">{code}</code>
      </pre>
    </figure>
  )
}
