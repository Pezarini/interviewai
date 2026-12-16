'use client'

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react'
import { Send } from 'lucide-react'

import { cn } from '@/lib/utils'
import { BRAND } from '@/lib/brand'

const MIN_ROWS = 1
const MAX_HEIGHT = 200

export interface ComposerHandle {
  focus(): void
  reset(): void
}

interface ComposerProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  disabled?: boolean
  submitting?: boolean
  placeholder?: string
  className?: string
}

export const Composer = forwardRef<ComposerHandle, ComposerProps>(
  function Composer(
    {
      value,
      onChange,
      onSubmit,
      disabled = false,
      submitting = false,
      placeholder = 'Responda ou peça um esclarecimento…',
      className,
    },
    ref,
  ) {
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)

    useImperativeHandle(ref, () => ({
      focus: () => textareaRef.current?.focus(),
      reset: () => {
        if (textareaRef.current) textareaRef.current.style.height = 'auto'
      },
    }))

    // Auto-resize
    useEffect(() => {
      const el = textareaRef.current
      if (!el) return
      el.style.height = 'auto'
      el.style.height = `${Math.min(MAX_HEIGHT, el.scrollHeight)}px`
    }, [value])

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        if (!disabled && value.trim()) onSubmit()
      }
    }

    const canSubmit = !disabled && !submitting && value.trim().length > 0

    return (
      <div
        className={cn(
          'flex items-end gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-card transition-colors',
          'focus-within:border-primary focus-within:shadow-input-focus',
          disabled && 'opacity-60',
          className,
        )}
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          rows={MIN_ROWS}
          maxLength={4000}
          placeholder={placeholder}
          aria-label={`Mensagem para a ${BRAND.name}`}
          className={cn(
            'flex-1 resize-none bg-transparent text-[16px] md:text-sm leading-relaxed text-foreground',
            'placeholder:text-muted-foreground/70 focus:outline-none',
            'disabled:cursor-not-allowed',
          )}
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          aria-label="Enviar mensagem"
          className={cn(
            'h-11 w-11 shrink-0 rounded-full bg-primary flex items-center justify-center',
            'text-primary-foreground shadow-md transition-all',
            'hover:bg-primary/90 active:scale-95',
            'disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100',
          )}
        >
          <Send className="h-5 w-5" aria-hidden />
        </button>
      </div>
    )
  },
)
