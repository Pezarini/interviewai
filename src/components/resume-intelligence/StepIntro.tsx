'use client'

import { Card, CardContent } from '@/components/ui/card'
import { BRAND } from '@/lib/brand'

const JOURNEY_STEPS = [
  {
    title: 'Oportunidade',
    description: 'Adicione a vaga que deseja analisar.',
  },
  {
    title: 'Currículo',
    description: 'Envie seu currículo para extração de evidências.',
  },
  {
    title: 'Diagnóstico',
    description: 'Receba um diagnóstico completo da candidatura.',
  },
  {
    title: 'Fortalecimento',
    description: 'Melhore os pontos importantes e gere seu currículo.',
  },
  {
    title: 'Entrevista',
    description: 'Inicie uma entrevista técnica baseada na vaga.',
  },
]

export function StepIntro() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-foreground">
          Vamos criar uma análise completa da sua candidatura.
        </h2>
        <p className="text-sm text-muted-foreground">
          Em poucos passos, a {BRAND.name} entenderá a vaga, seu currículo e mostrará como
          você pode se destacar.
        </p>
      </div>

      <Card tone="surface">
        <CardContent className="space-y-4 pt-6">
          <ol className="space-y-4">
            {JOURNEY_STEPS.map((step, index) => (
              <li key={step.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-elevated text-xs font-semibold text-muted-foreground">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">{step.title}</p>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        A {BRAND.name} cruza os requisitos da vaga com as evidências do seu currículo para
        mostrar o que já fortalece sua candidatura e o que ainda precisa ser
        desenvolvido — diagnosticar antes de gerar.
      </p>
    </div>
  )
}
