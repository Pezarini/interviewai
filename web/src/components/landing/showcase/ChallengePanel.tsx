import { Badge } from '@/components/ui/badge'
import { challenge } from '@/data/showcase'

/** Contexto do desafio: objetivo curto, dificuldade e instrução resumida. */
export function ChallengePanel() {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-primary-soft">
        {challenge.eyebrow}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h3 className="text-xl font-semibold text-foreground sm:text-2xl">
          {challenge.title}
        </h3>
        <Badge variant="warning">{challenge.difficulty}</Badge>
      </div>
      <p className="mt-3 text-sm text-muted-foreground sm:text-[15px]">
        {challenge.description}
      </p>
    </div>
  )
}
