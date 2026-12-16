'use client'

import { useCallback, useReducer } from 'react'

import type {
  ResumeDocumentSummary,
  RiSeniority,
  RiWorkModel,
  SuggestedFields,
} from '@/lib/service/resume-intelligence.types'

export type NovaAnaliseStep = 1 | 2 | 3

export const NOVA_ANALISE_TOTAL_STEPS = 3

export const JOB_DESCRIPTION_MIN_LENGTH = 50
export const JOB_DESCRIPTION_MAX_LENGTH = 30_000

export interface NovaAnaliseState {
  step: NovaAnaliseStep
  // Passo 2 — oportunidade
  description: string
  company: string
  roleTitle: string
  seniority: RiSeniority | ''
  workModel: RiWorkModel | ''
  location: string
  suggesting: boolean
  suggested: boolean
  /** Id da oportunidade persistida ao avançar do passo 2 (PATCH em re-edição). */
  opportunityId: string | null
  // Passo 3 — currículo
  documents: ResumeDocumentSummary[]
  documentsLoading: boolean
  selectedDocumentId: string | null
  uploading: boolean
  // Submissão / erros
  saving: boolean
  error: string | null
}

type TextField =
  | 'description'
  | 'company'
  | 'roleTitle'
  | 'location'

type Action =
  | { type: 'setText'; field: TextField; value: string }
  | { type: 'setSeniority'; value: RiSeniority | '' }
  | { type: 'setWorkModel'; value: RiWorkModel | '' }
  | { type: 'suggestStart' }
  | { type: 'suggestSuccess'; fields: SuggestedFields }
  | { type: 'suggestError'; error: string }
  | { type: 'opportunitySaved'; id: string }
  | { type: 'documentsLoadStart' }
  | { type: 'documentsLoaded'; documents: ResumeDocumentSummary[] }
  | { type: 'documentsLoadError'; error: string }
  | { type: 'uploadStart' }
  | { type: 'uploadSuccess'; document: ResumeDocumentSummary }
  | { type: 'uploadError'; error: string }
  | { type: 'selectDocument'; id: string }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'submitStart' }
  | { type: 'submitError'; error: string }

const initialState: NovaAnaliseState = {
  step: 1,
  description: '',
  company: '',
  roleTitle: '',
  seniority: '',
  workModel: '',
  location: '',
  suggesting: false,
  suggested: false,
  opportunityId: null,
  documents: [],
  documentsLoading: false,
  selectedDocumentId: null,
  uploading: false,
  saving: false,
  error: null,
}

function reducer(state: NovaAnaliseState, action: Action): NovaAnaliseState {
  switch (action.type) {
    case 'setText':
      return { ...state, [action.field]: action.value, error: null }
    case 'setSeniority':
      return { ...state, seniority: action.value, error: null }
    case 'setWorkModel':
      return { ...state, workModel: action.value, error: null }
    case 'suggestStart':
      return { ...state, suggesting: true, error: null }
    case 'suggestSuccess':
      return {
        ...state,
        suggesting: false,
        suggested: true,
        // Sugestões nunca sobrescrevem o que o usuário já digitou.
        company: state.company || action.fields.company || '',
        roleTitle: state.roleTitle || action.fields.roleTitle || '',
        seniority: state.seniority || action.fields.seniority || '',
        workModel: state.workModel || action.fields.workModel || '',
        location: state.location || action.fields.location || '',
      }
    case 'suggestError':
      return { ...state, suggesting: false, suggested: true, error: action.error }
    case 'opportunitySaved':
      return { ...state, opportunityId: action.id, saving: false }
    case 'documentsLoadStart':
      return { ...state, documentsLoading: true }
    case 'documentsLoaded':
      return { ...state, documentsLoading: false, documents: action.documents }
    case 'documentsLoadError':
      return { ...state, documentsLoading: false, error: action.error }
    case 'uploadStart':
      return { ...state, uploading: true, error: null }
    case 'uploadSuccess':
      return {
        ...state,
        uploading: false,
        documents: [action.document, ...state.documents],
        selectedDocumentId: action.document.id,
      }
    case 'uploadError':
      return { ...state, uploading: false, error: action.error }
    case 'selectDocument':
      return { ...state, selectedDocumentId: action.id, error: null }
    case 'next':
      if (state.step === 3) return state
      return { ...state, step: (state.step + 1) as NovaAnaliseStep, error: null }
    case 'back':
      if (state.step === 1) return state
      return {
        ...state,
        step: (state.step - 1) as NovaAnaliseStep,
        saving: false,
        error: null,
      }
    case 'submitStart':
      return { ...state, saving: true, error: null }
    case 'submitError':
      return { ...state, saving: false, error: action.error }
    default:
      return state
  }
}

export function canAdvance(state: NovaAnaliseState): boolean {
  switch (state.step) {
    case 1:
      return true
    case 2:
      return (
        state.description.trim().length >= JOB_DESCRIPTION_MIN_LENGTH &&
        state.description.length <= JOB_DESCRIPTION_MAX_LENGTH &&
        !state.saving &&
        !state.suggesting
      )
    case 3:
      return !!state.selectedDocumentId && !state.saving && !state.uploading
    default:
      return false
  }
}

export function useNovaAnaliseFlow() {
  const [state, dispatch] = useReducer(reducer, initialState)

  const setText = useCallback(
    (field: TextField, value: string) => dispatch({ type: 'setText', field, value }),
    [],
  )

  return {
    state,
    dispatch,
    setText,
    canAdvance: canAdvance(state),
  }
}
