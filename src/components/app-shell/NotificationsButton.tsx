'use client'

import { useEffect, useRef, useState } from 'react'
import { Bell, BellOff } from 'lucide-react'

import { cn } from '@/lib/utils'

interface NotificationsButtonProps {
  count?: number
}

export function NotificationsButton({ count = 0 }: NotificationsButtonProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className={cn(
          'relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors',
          'hover:border-border-strong hover:text-foreground'
        )}
        aria-label="Notificações"
        aria-expanded={open}
      >
        <Bell className="h-4 w-4" aria-hidden />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-border bg-elevated shadow-card-hover overflow-hidden z-50"
        >
          <div className="border-b border-border px-4 py-2.5">
            <p className="text-sm font-semibold text-foreground">Notificações</p>
          </div>
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
            <BellOff className="h-5 w-5 text-muted-foreground" aria-hidden />
            <p className="text-sm text-foreground">Nada por aqui ainda</p>
            <p className="text-xs text-muted-foreground">
              Você verá atualizações das suas entrevistas e feedbacks neste painel.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
