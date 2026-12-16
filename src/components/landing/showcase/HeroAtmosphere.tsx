import { AtmosphereLightPlate } from './AtmosphereLightPlate'
import { AtmosphereStage } from './AtmosphereStage'

/**
 * A luz em que o produto se assenta.
 *
 * Não é conteúdo. Removê-la não perde informação alguma — esse é o teste. Ela
 * faz três trabalhos, nenhum decorativo: escurece a periferia para que o olho
 * pouse na moldura sem seta nem rótulo; dá matéria, para o produto ler como
 * objeto num espaço iluminado em vez de retângulo sobre tela; e sangra para
 * além da dobra, sinalizando que a página continua.
 *
 * Regra que governa a intensidade: se o visitante NOTA a atmosfera
 * conscientemente, ela está forte demais. Vale igual para o movimento: quem
 * consegue DESCREVER a animação já perdeu.
 *
 * ─── ONDE a crista cai — e por que é o item mais importante do arquivo ───────
 *
 * A placa é ancorada ao TOPO do container, cujo offset é conhecido, com altura
 * explícita. Isso torna a posição da crista determinística:
 *
 *     crista = topo_do_container + offset_da_placa + 0,33 × altura_da_placa
 *
 * Os três pares (offset, altura) por breakpoint estão calibrados para a crista
 * cair uns 30–40px ACIMA da borda superior da janela, em qualquer largura. É
 * essa faixa clara visível logo acima da moldura que faz o produto parecer
 * preso à área iluminada, e não pousado sobre ela.
 *
 * Ancorar ao rodapé, como era antes, jogava a crista para DENTRO da janela —
 * escondida —, sobrando no vão só a barriga da luz. Era essa a causa da leitura
 * de "dois blocos com um degradê entre eles".
 *
 * ─── Modelo de camadas ──────────────────────────────────────────────────────
 *
 *                                              move?  ambiente?
 *   L1  piso de profundidade  CSS     ..........  não    não
 *   L2  placa (bloom, tigela, flanco)  Vetor ....  sim    respiração
 *   L5  aresta de crista      Vetor (na L2) .....  sim    —
 *   L3  luz principal         CSS     ..........  sim    drift 26s
 *   L3b luz de ambiente       CSS     ..........  sim    —
 *   L4  luz de preenchimento  CSS     ..........  sim    drift 19s
 *   L6  grão                  Vetor   ..........  não    não
 *   L8  vinheta               CSS     ..........  não    não
 *   L7  sombra de contato     CSS     ..........  não    não
 *
 * A ORDEM é fácil de errar: a vinheta fica ACIMA da luz mas ABAIXO da sombra do
 * produto e da moldura. Acima da moldura, ela acinzenta o produto; abaixo da
 * luz, não faz nada.
 *
 * O que se move é só a CENA (L2–L4). Moldura — vinheta, grão, amortecedores — e
 * a sombra de contato ficam paradas. Mover a sombra junto descolaria o produto
 * da luz no primeiro pixel de scroll.
 *
 * ─── Por que não há faixa horizontal ────────────────────────────────────────
 *
 *  1. dentro da placa, tudo morre bem antes do viewBox;
 *  2. cada gradiente CSS chega a `transparent` antes do fim da sua caixa —
 *     inclusive a L3, recentrada para 52% justamente para não tocar o topo;
 *  3. amortecedores de topo e base com paradas escalonadas. Uma rampa curta tem
 *     derivada alta no fim e a borda reaparece como linha.
 *
 * As amplitudes de drift (≈1%) são pequenas o bastante para nenhuma camada
 * expor uma aresta ao se deslocar.
 *
 * ─── Contrato de evolução ───────────────────────────────────────────────────
 *
 *   trocar o acento da marca ......... um token (`--primary`)
 *   esquentar ou esfriar o clima ..... `--atmos-warm` / `--atmos-rose`
 *   mais ou menos profundidade ....... L7 e L8
 *   MUDAR A FORMA DA LUZ ............. único caso que exige tocar a placa
 */

/** L6 — ruído gerado por vetor, embutido. Não é estilo: existe só para impedir
 *  que gradientes largos formem banding em telas de 8 bits. */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23g)'/%3E%3C/svg%3E\")"

/** Fora de vista, o ambiente para. Loop rodando onde ninguém vê é bateria
 *  queimada sem contrapartida (R6). */
const PAUSED_OFFSCREEN =
  'group-data-[ambient=off]/atmos:[animation-play-state:paused]'

/** Distância do topo do container até o topo da seção do showcase — ou seja,
 *  até a borda superior da janela. Repetida na L7, que precisa se alinhar ao
 *  objeto e não ao container. */
const TO_WINDOW_TOP = 'top-[24rem] sm:top-[28rem] lg:top-[36rem]'

export function HeroAtmosphere() {
  return (
    <div
      aria-hidden
      // `isolate` contém os blend modes: sem isso o `screen` alcançaria o fundo
      // da página. O topo sobe muito acima da seção — a luz precisa começar
      // dentro do Hero, ou a abertura lê como duas peças coladas.
      className="pointer-events-none absolute inset-x-0 -top-[24rem] bottom-0 isolate -z-10 overflow-hidden sm:-top-[28rem] lg:-top-[36rem]"
    >
      {/* L1 — piso de profundidade. Morre em 74%: um piso que alcança a aresta
          desenha um arco visível em vez de levantar o preto. Fica parado. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(140% 88% at 50% 92%, hsl(var(--atmos-lift) / 0.95) 0%, hsl(var(--atmos-lift) / 0.4) 42%, transparent 74%)',
        }}
      />

      {/* ─── A CENA: o que se move ─────────────────────────────────────────── */}
      <AtmosphereStage>
        {/* L2 + L5 — a placa. A respiração vive no WRAPPER: transformar o SVG
            diretamente força re-rasterizar a cada quadro. Origem embaixo, para
            a luz inchar para cima como massa, e não pulsar como um botão. */}
        <div
          className={`absolute inset-x-0 top-20 h-[52rem] origin-bottom animate-plate-breathe sm:h-[64rem] lg:h-[86rem] ${PAUSED_OFFSCREEN}`}
        >
          <AtmosphereLightPlate className="h-full w-full" />
        </div>

        {/* L3 — luz principal (quente). Centro em 52% para a elipse morrer antes
            da aresta superior do container. Drift só em lg+: no mobile o teto de
            camadas promovidas é menor (R4). */}
        <div
          className={`absolute inset-0 mix-blend-screen lg:animate-drift-slow ${PAUSED_OFFSCREEN}`}
          style={{
            background:
              'radial-gradient(60% 40% at 22% 52%, hsl(var(--atmos-warm) / 0.12) 0%, hsl(var(--atmos-warm) / 0.04) 44%, transparent 70%)',
          }}
        />

        {/* L3b — o abraço sobre o Hero. Alfa quase nulo: precisa ser SENTIDO
            como ar em volta do texto, nunca visto como mancha. */}
        <div
          className="absolute inset-x-0 top-0 h-[46%] mix-blend-screen"
          style={{
            background:
              'radial-gradient(72% 100% at 50% 100%, hsl(var(--primary) / 0.09) 0%, hsl(var(--primary) / 0.03) 40%, transparent 72%)',
          }}
        />

        {/* L4 — preenchimento (acento). Ciclo de 19s contra os 26s da L3: sem
            divisor comum pequeno, o par leva minutos para voltar a coincidir.
            Ciclos que ressincronizam são o que faz um loop ser notado. */}
        <div
          className={`absolute inset-0 hidden mix-blend-screen lg:block lg:animate-drift-slower ${PAUSED_OFFSCREEN}`}
          style={{
            background:
              'radial-gradient(54% 42% at 82% 64%, hsl(var(--primary) / 0.2) 0%, hsl(var(--primary) / 0.06) 46%, transparent 74%)',
          }}
        />
      </AtmosphereStage>

      {/* ─── A MOLDURA: o que fica parado ──────────────────────────────────── */}

      {/* L6 — grão. Fora no mobile, onde o banding é menos provável e o custo de
          memória importa mais. */}
      <div
        className="absolute inset-0 hidden opacity-[0.038] mix-blend-overlay lg:block"
        style={{ backgroundImage: GRAIN, backgroundRepeat: 'repeat' }}
      />

      {/* L8 — vinheta. Núcleo transparente aberto até 44%: precisa deixar os
          FLANCOS da janela iluminados. Fechá-lo antes disso apagava exatamente
          a luz que faz o produto parecer encaixado nela. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(126% 88% at 50% 50%, transparent 44%, hsl(var(--background) / 0.2) 64%, hsl(var(--background) / 0.6) 82%, hsl(var(--background) / 0.92) 94%, hsl(var(--background)) 100%)',
        }}
      />

      {/* Amortecedor de TOPO — seguro contra faixa na aresta superior. Invisível
          sobre a página (mesma cor de fundo). */}
      <div
        className="absolute inset-x-0 top-0 h-40"
        style={{
          background:
            'linear-gradient(to top, transparent 0%, hsl(var(--background) / 0.5) 44%, hsl(var(--background) / 0.88) 78%, hsl(var(--background)) 100%)',
        }}
      />

      {/* Amortecedor de BASE — alto e escalonado. Uma rampa curta reaparece como
          linha porque sua derivada no fim é alta demais. */}
      <div
        className="absolute inset-x-0 bottom-0 h-[26rem]"
        style={{
          background:
            'linear-gradient(to bottom, transparent 0%, hsl(var(--background) / 0.12) 28%, hsl(var(--background) / 0.45) 56%, hsl(var(--background) / 0.82) 80%, hsl(var(--background)) 100%)',
        }}
      />

      {/* L7 — sombra de CONTATO, alinhada à janela (não ao container) e PARADA.
          Curta e fraca: só o escurecimento onde a moldura toca a luz. Névoa
          larga em volta do objeto é o que faz um render parecer colagem — e
          apagaria os flancos, que são o que amarra o produto à cena. */}
      <div className={`absolute inset-x-0 h-[44rem] px-4 sm:px-6 lg:px-8 ${TO_WINDOW_TOP}`}>
        <div
          className="mx-auto h-full w-full max-w-6xl"
          style={{
            background:
              'radial-gradient(ellipse 64% 44% at 50% 30%, hsl(var(--background) / 0.6) 0%, hsl(var(--background) / 0.2) 46%, transparent 70%)',
          }}
        />
      </div>
    </div>
  )
}
