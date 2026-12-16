import { CheckCircle2, ChevronDown } from 'lucide-react'

import { cn } from '@/lib/utils'
import { codeResult, codeSnippet, type CodeTokenKind } from '@/data/showcase'

const TOKEN_CLASS: Record<CodeTokenKind, string> = {
  keyword: 'text-code-keyword',
  function: 'text-code-function',
  string: 'text-code-string',
  punctuation: 'text-code-punctuation',
}

/**
 * Editor visual simplificado — não uma IDE.
 *
 * Duas decisões carregam este componente:
 *
 * 1. Nenhuma biblioteca de highlight. O trecho é fixo, então vem pré-tokenizado
 *    como dado e sai como spans: zero bundle, zero custo de runtime, controle
 *    exato de cor.
 * 2. Os números de linha vivem numa calha `aria-hidden`, FORA do `<code>`. Se
 *    fossem texto dentro dele, todo leitor de tela recitaria "um def group..."
 */
export function CodePanel() {
  return (
    <figure
      aria-label={codeSnippet.label}
      className="overflow-hidden rounded-xl border border-border bg-background/50"
    >
      <figcaption className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <span className="text-xs font-medium text-muted-foreground">
          {codeSnippet.caption}
        </span>
        <span
          aria-hidden
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground"
        >
          {codeSnippet.language}
          <ChevronDown className="h-3 w-3" />
        </span>
      </figcaption>

      <div className="flex overflow-x-auto">
        {/* Calha decorativa: alinhada ao código pela mesma métrica de linha. */}
        <div
          aria-hidden
          className="select-none border-r border-border/60 px-3 py-3 text-right font-mono text-xs leading-6 text-subtle-foreground"
        >
          {codeSnippet.lines.map((_, index) => (
            <div key={index}>{index + 1}</div>
          ))}
        </div>

        {/* Sem `role="img"` aqui: ele nomearia o bloco mas esconderia o código
            inteiro da árvore de acessibilidade. O motivo original — números de
            linha sendo recitados — já morre na calha `aria-hidden` acima. */}
        <pre className="min-w-0 flex-1 px-4 py-3 font-mono text-xs leading-6">
          <code>
            {codeSnippet.lines.map((tokens, index) => (
              <span key={index} className="block">
                {tokens.map((token, position) => (
                  <span
                    key={position}
                    className={cn(
                      token.kind ? TOKEN_CLASS[token.kind] : 'text-foreground'
                    )}
                  >
                    {token.text}
                  </span>
                ))}
              </span>
            ))}
          </code>
        </pre>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-border px-4 py-3">
        <span className="inline-flex items-center gap-2 text-sm text-success">
          <CheckCircle2 className="h-4 w-4" aria-hidden />
          {codeResult.status}
        </span>
        <span className="text-xs text-muted-foreground">
          {codeResult.metricLabel}{' '}
          <span className="text-foreground">{codeResult.metricValue}</span>
        </span>
      </div>
    </figure>
  )
}
