import { cn } from '@/lib/utils'
import { formatElapsedShort } from '@/lib/interview/selectors'
import type { TimelineItem as TimelineItemData } from '@/lib/interview/selectors'

const stateRingClass: Record<TimelineItemData['state'], string> = {
  done: 'border-success bg-success',
  current: 'border-primary bg-primary shadow-glow-soft',
  upcoming: 'border-border bg-transparent',
}

const stateLabelClass: Record<TimelineItemData['state'], string> = {
  done: 'text-foreground',
  current: 'text-foreground font-medium',
  upcoming: 'text-subtle-foreground',
}

export function TimelineItem({
  item,
  showElapsed = true,
}: {
  item: TimelineItemData
  showElapsed?: boolean
}) {
  return (
    <li className="flex items-center gap-3">
      <span
        className={cn(
          'inline-flex h-3 w-3 shrink-0 rounded-full border-2',
          stateRingClass[item.state],
        )}
        aria-hidden
      />
      <span className={cn('flex-1 text-sm', stateLabelClass[item.state])}>
        {item.label}
      </span>
      {item.state === 'current' && (
        <span className="text-[11px] uppercase tracking-wide text-primary-soft">
          Atual
        </span>
      )}
      {item.state !== 'current' && showElapsed && item.elapsedMs != null && (
        <span className="text-xs text-subtle-foreground tabular-nums">
          {formatElapsedShort(item.elapsedMs)}
        </span>
      )}
    </li>
  )
}
