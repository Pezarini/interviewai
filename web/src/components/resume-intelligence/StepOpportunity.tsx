'use client'

import { Lock, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/Textarea'
import { cn } from '@/lib/utils'
import type {
  RiSeniority,
  RiWorkModel,
} from '@/lib/service/resume-intelligence.types'
import type { NovaAnaliseState } from './use-nova-analise-flow'
import { JOB_DESCRIPTION_MIN_LENGTH } from './use-nova-analise-flow'
import { BRAND } from '@/lib/brand'

const SENIORITY_OPTIONS: Array<{ value: RiSeniority; label: string }> = [
  { value: 'junior', label: 'Júnior' },
  { value: 'pleno', label: 'Pleno' },
  { value: 'senior', label: 'Sênior' },
  { value: 'especialista', label: 'Especialista / Staff' },
  { value: 'lideranca', label: 'Liderança' },
]

const WORK_MODEL_OPTIONS: Array<{ value: RiWorkModel; label: string }> = [
  { value: 'remoto', label: 'Remoto' },
  { value: 'hibrido', label: 'Híbrido' },
  { value: 'presencial', label: 'Presencial' },
]

function DarkSelect({
  id,
  value,
  onChange,
  placeholder,
  options,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  options: Array<{ value: string; label: string }>
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        'h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm transition-colors',
        'focus:border-primary/60 focus:outline-none focus:shadow-input-focus',
        value ? 'text-foreground' : 'text-subtle-foreground',
      )}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

interface StepOpportunityProps {
  state: NovaAnaliseState
  onTextChange: (
    field: 'description' | 'company' | 'roleTitle' | 'location',
    value: string,
  ) => void
  onSeniorityChange: (value: RiSeniority | '') => void
  onWorkModelChange: (value: RiWorkModel | '') => void
  onSuggest: () => void
}

export function StepOpportunity({
  state,
  onTextChange,
  onSeniorityChange,
  onWorkModelChange,
  onSuggest,
}: StepOpportunityProps) {
  const descriptionTooShort =
    state.description.trim().length > 0 &&
    state.description.trim().length < JOB_DESCRIPTION_MIN_LENGTH

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-foreground">1. Onde está a vaga?</h2>
        <p className="text-sm text-muted-foreground">
          Cole a descrição completa da oportunidade. A {BRAND.name} vai entender os
          requisitos e critérios para comparar com o seu currículo.
        </p>
      </div>

      <div className="space-y-3">
        <Textarea
          label="Descrição da vaga"
          value={state.description}
          onChange={(event) => onTextChange('description', event.target.value)}
          placeholder="Cole aqui o texto completo da vaga…"
          rows={10}
          error={
            descriptionTooShort
              ? `A descrição precisa ter pelo menos ${JOB_DESCRIPTION_MIN_LENGTH} caracteres.`
              : undefined
          }
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-subtle-foreground">
            A {BRAND.name} tenta identificar empresa, cargo, senioridade, modalidade e
            localização a partir do texto.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onSuggest}
            disabled={
              state.suggesting ||
              state.description.trim().length < JOB_DESCRIPTION_MIN_LENGTH
            }
          >
            <Sparkles className="mr-2 h-4 w-4" aria-hidden />
            {state.suggesting ? 'Analisando descrição…' : 'Analisar descrição'}
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground">
            2. Informações adicionais (opcional)
          </h3>
          <p className="text-xs text-muted-foreground">
            {state.suggested
              ? `Confira os valores sugeridos pela ${BRAND.name} e corrija o que for preciso.`
              : `Essas informações ajudam a ${BRAND.name} a entender melhor o contexto da oportunidade.`}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Empresa" htmlFor="ri-company">
            <Input
              value={state.company}
              onChange={(event) => onTextChange('company', event.target.value)}
              placeholder="Ex.: Stripe"
              maxLength={200}
            />
          </FormField>
          <FormField label="Cargo" htmlFor="ri-role-title">
            <Input
              value={state.roleTitle}
              onChange={(event) => onTextChange('roleTitle', event.target.value)}
              placeholder="Ex.: Senior Backend Engineer"
              maxLength={200}
            />
          </FormField>
          <FormField label="Nível de senioridade" htmlFor="ri-seniority">
            <DarkSelect
              id="ri-seniority"
              value={state.seniority}
              onChange={(value) => onSeniorityChange(value as RiSeniority | '')}
              placeholder="Selecione o nível"
              options={SENIORITY_OPTIONS}
            />
          </FormField>
          <FormField label="Modelo de trabalho" htmlFor="ri-work-model">
            <DarkSelect
              id="ri-work-model"
              value={state.workModel}
              onChange={(value) => onWorkModelChange(value as RiWorkModel | '')}
              placeholder="Selecione o modelo"
              options={WORK_MODEL_OPTIONS}
            />
          </FormField>
          <FormField label="Localização" htmlFor="ri-location" className="sm:col-span-2">
            <Input
              value={state.location}
              onChange={(event) => onTextChange('location', event.target.value)}
              placeholder="Ex.: Remoto, São Paulo - SP"
              maxLength={200}
            />
          </FormField>
        </div>

        <p className="flex items-center gap-2 text-xs text-subtle-foreground">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
          Suas informações são privadas e utilizadas apenas para análise da candidatura.
        </p>
      </div>
    </div>
  )
}
