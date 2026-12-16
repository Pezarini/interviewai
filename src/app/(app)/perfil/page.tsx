'use client'

import { FileText } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'

export default function PerfilPage() {
  return (
    <div className="mx-auto max-w-xl py-12">
      <EmptyState
        icon={FileText}
        title="Perfil Profissional"
        description="Em breve, seu currículo e portfólio passam a alimentar a mesma leitura contínua."
        action={<Badge variant="default">Em construção</Badge>}
      />
    </div>
  )
}
