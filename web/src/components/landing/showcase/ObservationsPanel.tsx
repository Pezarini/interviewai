import { Sparkles } from 'lucide-react'

import { Stagger, StaggerItem } from '@/components/motion/stagger'
import { microStory } from '@/lib/motion'
import { observations } from '@/data/showcase'

/**
 * Primeiro passo da micro-história: a leitura do que foi feito. Entra antes das
 * evidências porque evidência é CONSEQUÊNCIA de observação — inverter a ordem
 * inverteria o argumento.
 */
export function ObservationsPanel() {
  return (
    <div className="rounded-xl border border-border bg-surface/60 p-5">
      <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
        <Sparkles className="h-4 w-4 text-primary-soft" aria-hidden />
        Observações
      </h3>

      <Stagger
        delayChildren={microStory.observations.delay}
        staggerChildren={microStory.observations.stagger}
        amount={0.15}
        role="list"
        className="mt-4 flex flex-col gap-4"
      >
        {observations.map(({ icon: Icon, title, description }) => (
          <StaggerItem key={title} role="listitem" className="flex gap-3">
            <span className="mt-0.5 inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-border text-primary-soft">
              <Icon className="h-3.5 w-3.5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  )
}
