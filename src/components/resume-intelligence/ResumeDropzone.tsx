'use client'

import * as React from 'react'
import { FileUp } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const ACCEPTED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]

const ACCEPT_ATTRIBUTE = '.pdf,.docx'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024

interface ResumeDropzoneProps {
  uploading: boolean
  onFile: (file: File) => void
  onInvalidFile: (reason: string) => void
}

export function ResumeDropzone({ uploading, onFile, onInvalidFile }: ResumeDropzoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)

  const handleFile = (file: File | undefined) => {
    if (!file) return

    const hasValidExtension = /\.(pdf|docx)$/i.test(file.name)
    if (!ACCEPTED_MIME_TYPES.includes(file.type) && !hasValidExtension) {
      onInvalidFile('Formato não suportado. Envie um arquivo PDF ou DOCX.')
      return
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      onInvalidFile('O arquivo excede o limite de 10MB.')
      return
    }

    onFile(file)
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Enviar currículo (PDF ou DOCX, máximo 10MB)"
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          inputRef.current?.click()
        }
      }}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        handleFile(event.dataTransfer.files?.[0])
      }}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center transition-colors',
        dragging
          ? 'border-primary/70 bg-primary/5'
          : 'border-border bg-surface/40 hover:border-border-strong',
        uploading && 'pointer-events-none opacity-60',
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        className="hidden"
        onChange={(event) => {
          handleFile(event.target.files?.[0])
          event.target.value = ''
        }}
      />

      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-elevated text-primary-soft">
        <FileUp className="h-6 w-6" aria-hidden />
      </div>

      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">
          {uploading ? 'Enviando currículo…' : 'Arraste e solte seu arquivo aqui'}
        </p>
        {!uploading && <p className="text-xs text-muted-foreground">ou</p>}
      </div>

      {!uploading && (
        <Button type="button" size="sm">
          Selecionar arquivo
        </Button>
      )}

      <p className="text-xs text-subtle-foreground">PDF ou DOCX · Máx. 10MB</p>
    </div>
  )
}
