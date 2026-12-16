'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronUp, LogOut } from 'lucide-react'

import { Avatar } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { removeAuthToken } from '@/lib/auth'

interface UserMenuCardProps {
  name: string
  subtitle?: string
}

export function UserMenuCard({ name, subtitle }: UserMenuCardProps) {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const handleSignOut = () => {
    removeAuthToken()
    router.push('/')
  }

  return (
    <div ref={ref} className="relative">
      {open && (
        <div className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-border bg-elevated shadow-card-hover overflow-hidden">
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-foreground hover:bg-surface-hover transition-colors"
          >
            <LogOut className="h-4 w-4 text-muted-foreground" aria-hidden />
            Sair
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        className={cn(
          'flex w-full items-center gap-3 rounded-xl border border-transparent px-2 py-2 text-left transition-colors',
          'hover:bg-surface-hover hover:border-border'
        )}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar name={name} size="sm" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{name}</p>
          {subtitle && (
            <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
          )}
        </div>
        <ChevronUp
          className={cn(
            'h-4 w-4 text-muted-foreground transition-transform',
            !open && 'rotate-180'
          )}
          aria-hidden
        />
      </button>
    </div>
  )
}
