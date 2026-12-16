import { Card } from '@/components/ui/card'
import { AnimatedBar } from '@/components/motion/animated-bar'
import { TimelineItem } from './TimelineItem'
import type { TimelineItem as TimelineItemData } from '@/lib/interview/selectors'

interface ProgressPanelProps {
  items: TimelineItemData[]
  percent: number
  currentIndex: number
  totalSections: number
}

export function ProgressPanel({
  items,
  percent,
  currentIndex,
  totalSections,
}: ProgressPanelProps) {
  return (
    <Card tone="surface" className="p-5 space-y-4">
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-foreground">
          Progresso da entrevista
        </h3>
        <span className="text-xs text-subtle-foreground">
          {totalSections > 0
            ? `Etapa ${Math.min(currentIndex + 1, totalSections)} de ${totalSections}`
            : ''}
        </span>
      </header>

      <div className="space-y-1.5">
        <AnimatedBar value={percent} />
        <p className="text-right text-xs text-subtle-foreground tabular-nums">
          {percent}%
        </p>
      </div>

      <ul className="space-y-2.5">
        {items.map((item) => (
          <TimelineItem key={item.slug} item={item} />
        ))}
      </ul>
    </Card>
  )
}
