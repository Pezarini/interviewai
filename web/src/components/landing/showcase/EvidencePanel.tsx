import { TopicChip } from '@/components/atoms/topic-chip'
import { Stagger, StaggerItem } from '@/components/motion/stagger'
import { microStory } from '@/lib/motion'
import { evidence } from '@/data/showcase'

/**
 * A carga útil da demonstração: o que a prática deixou registrado.
 * É o que dá sentido à barra de atualização do Perfil, dois tempos adiante.
 *
 * Segundo passo da micro-história. Entra DEPOIS das observações porque
 * evidência é consequência de observação — a ordem é o argumento.
 */
export function EvidencePanel() {
  return (
    <div className="rounded-xl border border-border bg-surface/60 p-5">
      <h3 className="text-sm font-medium text-foreground">{evidence.title}</h3>
      <Stagger
        delayChildren={microStory.evidence.delay}
        staggerChildren={microStory.evidence.stagger}
        amount={0.15}
        role="list"
        className="mt-4 flex flex-wrap gap-2"
      >
        {evidence.chips.map((chip) => (
          <StaggerItem key={chip} role="listitem">
            <TopicChip>{chip}</TopicChip>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  )
}
