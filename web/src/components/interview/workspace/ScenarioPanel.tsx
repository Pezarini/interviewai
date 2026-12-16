import { ExternalLink, Check } from 'lucide-react'

import { Card } from '@/components/ui/card'
import type { ScenarioContent } from '@/lib/interview/selectors'

interface ScenarioPanelProps {
  scenario: ScenarioContent
  onSeeDetails?: () => void
}

export function ScenarioPanel({ scenario, onSeeDetails }: ScenarioPanelProps) {
  return (
    <Card tone="surface" className="p-5 space-y-4">
      <h3 className="text-sm font-semibold text-foreground">
        Contexto
      </h3>

      <p className="text-sm text-muted-foreground leading-relaxed">
        {scenario.description}
      </p>

      {scenario.requirements.length > 0 && (
        <ul className="space-y-2">
          {scenario.requirements.map((req) => (
            <li
              key={req}
              className="flex items-start gap-2 text-sm text-foreground"
            >
              <Check
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                aria-hidden
              />
              <span>{req}</span>
            </li>
          ))}
        </ul>
      )}

      {onSeeDetails && (
        <button
          type="button"
          onClick={onSeeDetails}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-soft hover:text-primary transition-colors"
        >
          Ver detalhes do cenário
          <ExternalLink className="h-3 w-3" aria-hidden />
        </button>
      )}
    </Card>
  )
}
