import { ProgressPanel } from './ProgressPanel'
import { ScenarioPanel } from './ScenarioPanel'
import type {
  ScenarioContent,
  TimelineItem as TimelineItemData,
} from '@/lib/interview/selectors'

interface SidePanelsProps {
  timeline: TimelineItemData[]
  progressPercent: number
  currentSectionIndex: number
  totalSections: number
  scenario: ScenarioContent
  onSeeScenarioDetails?: () => void
}

export function SidePanels({
  timeline,
  progressPercent,
  currentSectionIndex,
  totalSections,
  scenario,
  onSeeScenarioDetails,
}: SidePanelsProps) {
  return (
    <aside className="flex flex-col gap-4">
      <ProgressPanel
        items={timeline}
        percent={progressPercent}
        currentIndex={currentSectionIndex}
        totalSections={totalSections}
      />
      <ScenarioPanel
        scenario={scenario}
        onSeeDetails={onSeeScenarioDetails}
      />
    </aside>
  )
}
