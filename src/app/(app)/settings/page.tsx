'use client'

import { Settings as SettingsIcon } from 'lucide-react'

import { EmptyState } from '@/components/ui/empty-state'
import { BRAND } from '@/lib/brand'

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-xl py-12">
      <EmptyState
        icon={SettingsIcon}
        title="Configurações em breve"
        description={`Preferências de conta e ajustes da ${BRAND.name} aparecerão por aqui.`}
      />
    </div>
  )
}
