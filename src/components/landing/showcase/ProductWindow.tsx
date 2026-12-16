import { WindowDots } from '@/components/ui/window-dots'
import { showcaseUser } from '@/data/showcase'
import { ShowcaseTabs } from './ShowcaseTabs'
import { ChallengePanel } from './ChallengePanel'
import { CodePanel } from './CodePanel'
import { ObservationsPanel } from './ObservationsPanel'
import { EvidencePanel } from './EvidencePanel'

const PANEL_ID = 'showcase-panel-codigo'

/**
 * A janela do produto.
 *
 * Só a moldura é nova — o produto dentro dela não muda. O trabalho da moldura é
 * transformar o produto em OBJETO e não em figura: é isso que permite, na Fase
 * 5, que a sombra projetada faça a janela se assentar dentro da cena em vez de
 * flutuar sobre ela.
 *
 * Deliberadamente ausentes: chrome de navegador, barra de endereço, URL falsa,
 * título de janela, recarregar/voltar. "Toolbar mínima" governa — inclusive
 * sobre o alternador de tema que aparece no prototip1 e some no prototip2 (OQ3).
 */
export function ProductWindow() {
  return (
    // Raio maior em telas grandes: a mesma curvatura que lê generosa em 600px
    // lê apertada em 1150px. A sombra projetada da cena vive na atmosfera (L7),
    // não aqui — duas sombras para o mesmo objeto leem como halo.
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card lg:rounded-[20px]">
      {/* Costura de material: o realce de topo que separa uma superfície
          empilhada de um retângulo pintado. Recuada das quinas, onde a curva
          já apagaria a linha e ela viraria só um ponto brilhante. */}
      <div aria-hidden className="px-8 sm:px-12">
        <div className="h-px bg-gradient-to-r from-transparent via-border-strong to-transparent" />
      </div>

      <div className="flex items-center gap-3 border-b border-border px-4 py-2 sm:px-5">
        <WindowDots className="hidden shrink-0 sm:flex" />
        <ShowcaseTabs panelId={PANEL_ID} />
        <span
          aria-hidden
          className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground sm:inline-flex"
        >
          {showcaseUser.initials}
        </span>
      </div>

      {/* Split 1.6 : 1, com peso à esquerda. Abaixo de lg os painéis empilham:
          comprimir duas colunas aqui destruiria a legibilidade do código. */}
      <div
        id={PANEL_ID}
        role="tabpanel"
        aria-labelledby="showcase-tab-codigo"
        tabIndex={0}
        className="grid grid-cols-1 gap-5 p-4 focus:outline-none sm:p-5 lg:grid-cols-[1.6fr_1fr] lg:gap-6 lg:p-6"
      >
        <div className="min-w-0 rounded-xl border border-border bg-surface/60 p-5">
          <ChallengePanel />
          <div className="mt-5">
            <CodePanel />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <ObservationsPanel />
          <EvidencePanel />
        </div>
      </div>
    </div>
  )
}
