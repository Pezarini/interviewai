'use client'

import { useEffect, useRef } from 'react'
import { Pause, Play } from 'lucide-react'

import { Button } from '@/components/ui/button'

interface PauseOverlayProps {
  open: boolean
  onResume: () => void
}

export function PauseOverlay({ open, onResume }: PauseOverlayProps) {
  const resumeRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    resumeRef.current?.focus()
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault()
        resumeRef.current?.focus()
      }
      if (e.key === 'Escape') onResume()
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      previouslyFocused?.focus?.()
    }
  }, [open, onResume])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Entrevista pausada"
      className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background/70 backdrop-blur-sm"
    >
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface px-8 py-6 shadow-card">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-elevated text-primary-soft">
          <Pause className="h-5 w-5" aria-hidden />
        </span>
        <div className="text-center">
          <p className="text-base font-semibold text-foreground">
            Entrevista pausada
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            O timer está congelado. Quando estiver pronto, retome para continuar a conversa.
          </p>
        </div>
        <Button ref={resumeRef} onClick={onResume}>
          <Play className="h-4 w-4" aria-hidden />
          Retomar entrevista
        </Button>
      </div>
    </div>
  )
}
