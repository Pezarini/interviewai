import { Lock } from 'lucide-react'

import { privacyNote } from '@/data/showcase'

/**
 * Pequena, silenciosa e estrutural.
 *
 * Fecha o argumento que competência sozinha não fecha: o registro é SEU. Aparece
 * exatamente no instante em que o visitante acabou de ver dados sendo escritos
 * a respeito dele.
 */
export function PrivacyNote() {
  return (
    <div className="mt-12 flex flex-col items-center gap-2.5 text-center lg:mt-16">
      <Lock className="h-4 w-4 text-primary-soft" aria-hidden />
      <p className="text-sm text-muted-foreground">{privacyNote}</p>
    </div>
  )
}
