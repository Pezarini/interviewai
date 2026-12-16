/**
 * L2 + L5 — a placa de luz orgânica: a FORMA, o VOLUME e a CRISTA.
 *
 * É a única camada que nenhuma função de gradiente CSS consegue produzir, e por
 * isso a única autorada como vetor. Tudo o mais na atmosfera é CSS.
 *
 * ─── A forma é uma TIGELA, não uma rampa ─────────────────────────────────────
 *
 * Erro que esta versão corrige: uma silhueta que descia da esquerda para a
 * direita deixava o flanco direito nascendo escuro — justamente onde a
 * referência tem a massa magenta mais forte, ao lado da janela.
 *
 * A referência mostra a luz subindo dos DOIS lados, com a janela encaixada na
 * depressão entre eles. É isso que faz o produto parecer preso à área iluminada
 * em vez de apoiado sobre um fundo bonito:
 *
 *     crista alta ────╮                        ╭──── flanco direito
 *      (creme)         ╰──────  depressão  ────╯      (magenta)
 *                            ↑ a janela mora aqui
 *
 * A assimetria é o ponto — crista esquerda mais alta e mais quente, flanco
 * direito mais baixo e mais frio. Simetria leria como blob, que é o anti-padrão.
 *
 * ─── O que separa iluminação de gradiente ────────────────────────────────────
 *
 * Um gradiente tem cor que muda. Luz tem FONTE. Quatro coisas carregam isso:
 *
 *  · o BLOOM, que vaza para a escuridão ACIMA da crista. Luz real não para na
 *    borda do objeto que ilumina — ela sangra;
 *  · a CRISTA com núcleo quente deslocado do centro. Luz real nunca ilumina uma
 *    aresta inteira por igual;
 *  · o BRILHO DO FLANCO direito, com temperatura própria: uma segunda incidência
 *    da mesma luz na outra parede da tigela, mais fria porque percorreu mais;
 *  · a PROGRESSÃO CROMÁTICA — creme → pêssego → rosa → magenta → violeta. Volume
 *    vem da cor virando, não do alfa caindo.
 *
 * ─── Regras técnicas ─────────────────────────────────────────────────────────
 *
 * 1. NENHUM FILTRO. A maciez vem do DECAIMENTO DO GRADIENTE, que é grátis: a
 *    silhueta é desenhada maior que a luz visível e o gradiente chega a zero bem
 *    antes da aresta do path. O olho nunca vê a borda. (R3)
 *
 * 2. NENHUMA COR LITERAL — todos os stops saem de tokens (critério 13).
 *    `var()` é INVÁLIDO em atributo de apresentação SVG; por isso `style`.
 *
 * 3. `preserveAspectRatio="none"`. Deliberado: com `slice`, a posição da crista
 *    dependeria da proporção da caixa, ou seja, da largura da viewport — e a
 *    crista precisa cair a uma distância PREVISÍVEL do topo da janela em toda
 *    largura. Esticar uma forma de luz difusa não tem custo visual; deixar a
 *    composição escorregar tem.
 *
 * 4. TUDO MORRE DENTRO DO viewBox — alfa remanescente numa aresta vira faixa
 *    horizontal visível.
 *
 * Nunca transformar este elemento diretamente. Quem se move é
 * um wrapper — transformar o SVG força re-rasterizar a cada frame.
 */
export function AtmosphereLightPlate({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 1200"
      preserveAspectRatio="none"
      className={className}
    >
      <defs>
        {/* Bloom: a fonte. Vaza para além da crista, na escuridão. */}
        <radialGradient
          id="atmos-bloom"
          gradientUnits="userSpaceOnUse"
          cx="440"
          cy="420"
          r="620"
        >
          <stop offset="0%" style={{ stopColor: 'hsl(var(--atmos-warm))', stopOpacity: 0.32 }} />
          <stop offset="32%" style={{ stopColor: 'hsl(var(--atmos-rose))', stopOpacity: 0.17 }} />
          <stop offset="64%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 0.07 }} />
          <stop offset="100%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 0 }} />
        </radialGradient>

        {/* Volume da tigela. Diagonal: o rosa se segura muito além do que o alfa
            sugeriria — é isso que dá corpo em vez de desbotamento. */}
        <linearGradient
          id="atmos-volume"
          gradientUnits="userSpaceOnUse"
          x1="280"
          y1="360"
          x2="1300"
          y2="1240"
        >
          <stop offset="0%" style={{ stopColor: 'hsl(var(--atmos-warm))', stopOpacity: 0.96 }} />
          <stop offset="11%" style={{ stopColor: 'hsl(var(--atmos-warm))', stopOpacity: 0.84 }} />
          <stop offset="27%" style={{ stopColor: 'hsl(var(--atmos-rose))', stopOpacity: 0.62 }} />
          <stop offset="48%" style={{ stopColor: 'hsl(var(--atmos-rose))', stopOpacity: 0.36 }} />
          <stop offset="72%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 0.19 }} />
          <stop offset="100%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 0 }} />
        </linearGradient>

        {/* Crista: núcleo quente à esquerda do centro, decaindo ao longo da
            aresta. É a linha de material que prova que há uma superfície. */}
        <radialGradient
          id="atmos-rim"
          gradientUnits="userSpaceOnUse"
          cx="430"
          cy="430"
          r="860"
        >
          <stop offset="0%" style={{ stopColor: 'hsl(var(--atmos-warm))', stopOpacity: 0.96 }} />
          <stop offset="15%" style={{ stopColor: 'hsl(var(--atmos-warm))', stopOpacity: 0.62 }} />
          <stop offset="40%" style={{ stopColor: 'hsl(var(--atmos-rose))', stopOpacity: 0.26 }} />
          <stop offset="70%" style={{ stopColor: 'hsl(var(--atmos-rose))', stopOpacity: 0.08 }} />
          <stop offset="100%" style={{ stopColor: 'hsl(var(--atmos-rose))', stopOpacity: 0 }} />
        </radialGradient>

        {/* Flanco direito: a outra parede da tigela. Mais fria porque a luz
            percorreu mais — rosa entrando em magenta e violeta. */}
        <radialGradient
          id="atmos-flank"
          gradientUnits="userSpaceOnUse"
          cx="1350"
          cy="700"
          r="620"
        >
          <stop offset="0%" style={{ stopColor: 'hsl(var(--atmos-rose))', stopOpacity: 0.7 }} />
          <stop offset="30%" style={{ stopColor: 'hsl(var(--atmos-rose))', stopOpacity: 0.42 }} />
          <stop offset="64%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 0.17 }} />
          <stop offset="100%" style={{ stopColor: 'hsl(var(--primary))', stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      {/* 1 · Bloom — pintado primeiro, para aparecer onde a massa não cobre. */}
      <ellipse cx="440" cy="420" rx="640" ry="400" fill="url(#atmos-bloom)" />

      {/* 2 · A tigela. Crista à esquerda, depressão no meio (onde a janela
             mora), flanco subindo de novo à direita. Sangra para fora do
             viewBox nos quatro lados: nenhuma aresta do path pode coincidir
             com uma aresta visível. */}
      <path
        d="M -180 1200
           L -180 726
           C 30 584, 212 402, 452 396
           C 710 390, 892 532, 1082 618
           C 1258 696, 1382 600, 1640 496
           L 1640 1200 Z"
        fill="url(#atmos-volume)"
      />

      {/* 3 · Brilho do flanco direito, dentro da massa. */}
      <path
        d="M 900 1200
           C 1000 900, 1160 720, 1258 696
           C 1382 600, 1500 548, 1640 496
           L 1640 1200 Z"
        fill="url(#atmos-flank)"
      />

      {/* 4 · Banda da crista: a mesma curva, fechada contra uma segunda
             deslocada para baixo. É a aresta iluminada, não um contorno. */}
      <path
        d="M -180 726
           C 30 584, 212 402, 452 396
           C 710 390, 892 532, 1082 618
           C 1258 696, 1382 600, 1640 496
           L 1640 646
           C 1380 748, 1262 842, 1076 766
           C 886 678, 714 540, 462 546
           C 226 552, 44 716, -180 858 Z"
        fill="url(#atmos-rim)"
      />
    </svg>
  )
}
