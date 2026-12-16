'use client'

import { Globe } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { BRAND } from '@/lib/brand'

export default function PresencaPage() {
  return (
    <div className="mx-auto max-w-xl py-12">
      <EmptyState
        icon={Globe}
        title="Presença Profissional"
        description={`Em breve, a ${BRAND.name} passa a observar também sua presença pública — para enriquecer o mesmo entendimento.`}
        action={<Badge variant="default">Em construção</Badge>}
      />
    </div>
  )
}
