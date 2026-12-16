'use client'

import { useRef, useState } from 'react'
import { X } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Composer, type ComposerHandle } from './Composer'
import { MessageCodeBlock } from './MessageCodeBlock'

const LANGUAGES = ['tsx', 'ts', 'js', 'jsx', 'python', 'go', 'sql', 'bash'] as const
type Language = (typeof LANGUAGES)[number]

interface ComposerDockProps {
  disabled?: boolean
  submitting?: boolean
  onSubmit: (payload: { text: string; code?: { language: string; code: string } }) => void
  className?: string
}

export function ComposerDock({
  disabled = false,
  submitting = false,
  onSubmit,
  className,
}: ComposerDockProps) {
  const [text, setText] = useState('')
  const [codeMode, setCodeMode] = useState(false)
  const [language, setLanguage] = useState<Language>('tsx')
  const [code, setCode] = useState('')
  const composerRef = useRef<ComposerHandle | null>(null)

  const handleSubmit = () => {
    const cleanText = text.trim()
    const cleanCode = code.trim()
    if (!cleanText && !cleanCode) return
    onSubmit({
      text: cleanText,
      code: cleanCode ? { language, code: cleanCode } : undefined,
    })
    setText('')
    setCode('')
    setCodeMode(false)
    composerRef.current?.reset()
  }

  return (
    <div className={cn('space-y-3', className)}>
      {codeMode && (
        <CodeAttachmentEditor
          language={language}
          onLanguageChange={setLanguage}
          code={code}
          onCodeChange={setCode}
          onClose={() => {
            setCodeMode(false)
            setCode('')
          }}
        />
      )}

      <Composer
        ref={composerRef}
        value={text}
        onChange={setText}
        onSubmit={handleSubmit}
        disabled={disabled}
        submitting={submitting}
      />

      <div className="flex items-center justify-between">
        <span className="text-[11px] text-subtle-foreground order-last">
          <kbd className="rounded border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px]">
            Enter
          </kbd>{' '}
          para enviar ·{' '}
          <kbd className="rounded border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px]">
            Shift+Enter
          </kbd>{' '}
          quebra linha
        </span>
      </div>
    </div>
  )
}

function CodeAttachmentEditor({
  language,
  onLanguageChange,
  code,
  onCodeChange,
  onClose,
}: {
  language: Language
  onLanguageChange: (lang: Language) => void
  code: string
  onCodeChange: (code: string) => void
  onClose: () => void
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface shadow-card">
      <header className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-foreground">Anexar código</span>
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as Language)}
            className="rounded-md border border-border bg-elevated px-2 py-0.5 text-xs text-foreground focus:outline-none focus:border-primary"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cancelar anexo de código"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-elevated hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </header>
      <textarea
        value={code}
        onChange={(e) => onCodeChange(e.target.value)}
        rows={6}
        placeholder={`// cole ou escreva seu trecho em ${language}…`}
        className="w-full resize-y rounded-b-2xl bg-transparent px-3 py-2.5 font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
      />
      {code.trim() && (
        <div className="border-t border-border p-3">
          <p className="mb-2 text-[11px] uppercase tracking-wide text-subtle-foreground">
            Pré-visualização
          </p>
          <MessageCodeBlock language={language} code={code} />
        </div>
      )}
    </div>
  )
}
