'use client'

import * as React from 'react'
import { Check, Pencil } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/Textarea'
import { cn } from '@/lib/utils'
import type { RewriteChange } from '@/lib/service/resume-intelligence.types'

/**
 * Um bloco antes/depois da revisão (tela 8). O diff é por construção: o
 * applier devolve exatamente o trecho substituído/anexado — sem lib de diff.
 */
export function ReviewChangeBlock({
  change,
  included,
  busy,
  onToggle,
  onEdit,
}: {
  change: RewriteChange
  included: boolean
  busy: boolean
  onToggle: () => void
  onEdit: (editedText: string) => void | Promise<void>
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState('')

  const startEditing = () => {
    setDraft(change.after)
    setEditing(true)
  }

  const saveEdit = () => {
    const text = draft.trim()
    if (text.length < 10) return
    setEditing(false)
    void onEdit(draft)
  }

  return (
    <Card tone="surface" className={cn(!included && 'opacity-60')}>
      <CardContent className="space-y-3 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-foreground">
              {change.targetLabel}
            </p>
            <Badge variant={change.kind === 'append' ? 'primary' : 'tag'}>
              {change.kind === 'append' ? 'Novo item' : 'Atualização'}
            </Badge>
          </div>
          {!included && <Badge variant="default">Fora da versão</Badge>}
        </div>

        {change.before !== null && (
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-subtle-foreground">
              Antes
            </p>
            <p className="rounded-lg border border-danger/25 bg-danger/5 px-3 py-2 text-sm text-muted-foreground line-through decoration-danger/50">
              {change.before}
            </p>
          </div>
        )}

        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-subtle-foreground">
            Depois
          </p>
          {editing ? (
            <div className="space-y-2">
              <Textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={4}
                maxLength={2000}
                autoFocus
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={saveEdit}
                  disabled={busy || draft.trim().length < 10}
                >
                  <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Salvar
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditing(false)}
                  disabled={busy}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          ) : (
            <p className="rounded-lg border border-success/25 bg-success/5 px-3 py-2 text-sm text-foreground">
              {change.after}
            </p>
          )}
        </div>

        {!editing && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={included ? 'ghost' : 'outline'}
              onClick={onToggle}
              disabled={busy}
            >
              {included ? 'Não incluir esta mudança' : 'Incluir esta mudança'}
            </Button>
            <Button size="sm" variant="outline" onClick={startEditing} disabled={busy}>
              <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Editar
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
