'use client'

import * as React from 'react'
import { Plus, Search, X } from 'lucide-react'

import { cn } from '@/lib/utils'

const SUGGESTIONS = [
  'Node.js',
  'TypeScript',
  'React',
  'Next.js',
  'PostgreSQL',
  'AWS',
  'Docker',
  'Kubernetes',
  'Python',
  'Go',
  'Java',
  'GraphQL',
]

type StackTagInputProps = {
  value: string[]
  onChange: (next: string[]) => void
  className?: string
}

export function StackTagInput({ value, onChange, className }: StackTagInputProps) {
  const [draft, setDraft] = React.useState('')
  const inputRef = React.useRef<HTMLInputElement>(null)

  const normalized = (raw: string) => raw.trim()

  const addTag = (raw: string) => {
    const tag = normalized(raw)
    if (!tag) return
    const exists = value.some((existing) => existing.toLowerCase() === tag.toLowerCase())
    if (exists) {
      setDraft('')
      return
    }
    onChange([...value, tag])
    setDraft('')
  }

  const removeTag = (tag: string) => {
    onChange(value.filter((existing) => existing !== tag))
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addTag(draft)
      return
    }
    if (event.key === 'Backspace' && draft.length === 0 && value.length > 0) {
      event.preventDefault()
      removeTag(value[value.length - 1])
    }
  }

  const availableSuggestions = SUGGESTIONS.filter(
    (suggestion) => !value.some((existing) => existing.toLowerCase() === suggestion.toLowerCase()),
  )

  return (
    <div className={cn('space-y-3', className)}>
      <div
        className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 transition-colors focus-within:border-border-strong focus-within:shadow-input-focus"
        onClick={() => inputRef.current?.focus()}
      >
        <Search className="h-4 w-4 text-subtle-foreground" />
        <input
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ex: Node.js, TypeScript, PostgreSQL, AWS..."
          className="flex-1 bg-transparent text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none"
          aria-label="Adicionar tecnologia à stack"
        />
        {draft.trim().length > 0 && (
          <button
            type="button"
            onClick={() => addTag(draft)}
            className="rounded-md p-1 text-primary-soft transition-colors hover:bg-primary/10"
            aria-label="Adicionar"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/15 py-1 pl-3 pr-1.5 text-xs font-medium text-foreground"
            >
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="flex h-4 w-4 items-center justify-center rounded-full text-primary-soft transition-colors hover:bg-primary/25 hover:text-foreground"
                aria-label={`Remover ${tag}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {availableSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {availableSuggestions.slice(0, 6).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addTag(suggestion)}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface/60 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
            >
              {suggestion}
              <Plus className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
