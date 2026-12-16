import { cn } from '@/lib/utils'

/**
 * Os três controles de uma janela de desktop.
 *
 * As cores vêm de tokens `--window-*` dedicados, não de danger/warning/success:
 * estes pontos não são estados semânticos, e acoplá-los à paleta de erro faria
 * uma futura mudança nela repintar um controle de janela sem ninguém perceber.
 *
 * Puramente decorativo — sai da árvore de acessibilidade.
 */
export function WindowDots({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('flex items-center gap-2', className)}>
      <span className="h-3 w-3 rounded-full bg-window-close/90" />
      <span className="h-3 w-3 rounded-full bg-window-minimize/90" />
      <span className="h-3 w-3 rounded-full bg-window-zoom/90" />
    </div>
  )
}
