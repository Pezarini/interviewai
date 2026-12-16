import { ChevronRight } from 'lucide-react'

import { Reveal } from '@/components/motion/reveal'
import { microStory } from '@/lib/motion'
import { profileUpdate } from '@/data/showcase'

/**
 * O desfecho narrativo: onde a demonstração vira CONTINUIDADE. Confirma que a
 * ação deixou algo para trás.
 *
 * Uma restrição de layout domina este componente: a moldura precisa de
 * `overflow-hidden` para arredondar os cantos, e esta barra precisa ultrapassar
 * a moldura dos dois lados. Por isso ela é IRMÃ da moldura, nunca filha — o
 * detalhe que faz a composição parecer autoral é justamente o que seria
 * recortado se ela vivesse dentro.
 *
 * Sem deltas numéricos: não se exibe pontuação sem base real.
 * O que se mostra é estado de evidência, que é verificável.
 *
 * Terceiro e último passo da micro-história — o momento em que a demonstração
 * vira continuidade. Sobe por último, e depois tudo para: é a resposta de
 * "o que mudou?" que justifica a sequência inteira existir.
 */
export function ProfileUpdateBar() {
  return (
    <Reveal
      delay={microStory.profile.delay}
      amount={0.2}
      className="relative z-10 -mt-8 sm:-mx-6 lg:-mx-10"
    >
      <div className="flex items-center gap-4 overflow-hidden rounded-2xl border border-border bg-elevated/95 px-5 py-4 shadow-card-hover backdrop-blur-xl sm:px-6">
        <p className="hidden shrink-0 text-sm font-medium text-foreground lg:block">
          {profileUpdate.label}
        </p>
        <span aria-hidden className="hidden h-8 w-px bg-border lg:block" />

        <ul className="scrollbar-none flex min-w-0 flex-1 items-center gap-2 overflow-x-auto sm:gap-3">
          {/* Rótulo curto no mobile, onde a frase completa não cabe. */}
          <li className="shrink-0 text-sm font-medium text-foreground lg:hidden">
            Perfil atualizado
          </li>
          {profileUpdate.items.map(({ competency, state }) => (
            <li
              key={competency}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2"
            >
              <span className="text-sm text-foreground">{competency}</span>
              <span className="text-xs text-success">{state}</span>
            </li>
          ))}
        </ul>

        <ChevronRight
          aria-hidden
          className="hidden h-5 w-5 shrink-0 text-subtle-foreground sm:block"
        />
      </div>
    </Reveal>
  )
}
