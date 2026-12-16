import { Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { BRAND } from '@/lib/brand'
import { MARKETING_ENABLED } from '@/lib/flags'

export function ProPlanCard() {
  if (!MARKETING_ENABLED) return null

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-hero-aurora p-4">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-primary-soft">
        <Sparkles className="h-3.5 w-3.5" aria-hidden />
        {BRAND.name} Pro
      </div>
      <p className="mt-2 text-sm text-foreground/90 leading-snug">
        Entrevistas ilimitadas, leitura aprofundada e memória completa da sua evolução.
      </p>
      <Button size="sm" className="mt-3 w-full">
        Conhecer o Pro
      </Button>
    </div>
  )
}
