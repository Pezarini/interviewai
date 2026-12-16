'use client'

import { useCallback, useReducer } from 'react'

import type {
  OnboardingAiIntensity,
  OnboardingDuration,
  OnboardingGoal,
  OnboardingInterviewType,
  OnboardingRole,
  OnboardingSeniority,
} from '@/types/onboarding'
import type { OnboardingFlowState } from '@/lib/onboarding/mapping'

type StepNumber = 1 | 2 | 3 | 4

type FieldUpdate =
  | { field: 'goal'; value: OnboardingGoal }
  | { field: 'role'; value: OnboardingRole }
  | { field: 'seniority'; value: OnboardingSeniority }
  | { field: 'stack'; value: string[] }
  | { field: 'interviewType'; value: OnboardingInterviewType }
  | { field: 'aiIntensity'; value: OnboardingAiIntensity }
  | { field: 'duration'; value: OnboardingDuration }

type Action =
  | { type: 'setField'; update: FieldUpdate }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'submitStart' }
  | { type: 'submitSuccess' }
  | { type: 'submitError'; error: string }

const initialState: OnboardingFlowState = {
  step: 1,
  stack: [],
  aiIntensity: 'balanced',
  duration: 30,
  interviewType: 'mixed',
  saving: false,
  error: null,
}

function reducer(state: OnboardingFlowState, action: Action): OnboardingFlowState {
  switch (action.type) {
    case 'setField':
      return { ...state, [action.update.field]: action.update.value, error: null }
    case 'next':
      if (state.step === 4) return state
      return { ...state, step: (state.step + 1) as StepNumber }
    case 'back':
      if (state.step === 1) return state
      return { ...state, step: (state.step - 1) as StepNumber, error: null }
    case 'submitStart':
      return { ...state, saving: true, error: null }
    case 'submitSuccess':
      return { ...state, saving: false, error: null }
    case 'submitError':
      return { ...state, saving: false, error: action.error }
    default:
      return state
  }
}

export function canAdvance(state: OnboardingFlowState): boolean {
  switch (state.step) {
    case 1:
      return !!state.goal
    case 2:
      return !!state.role && !!state.seniority
    case 3:
      return !!state.interviewType && !!state.aiIntensity && !!state.duration
    case 4:
      return !state.saving
    default:
      return false
  }
}

export function useOnboardingFlow() {
  const [state, dispatch] = useReducer(reducer, initialState)

  const setField = useCallback((update: FieldUpdate) => {
    dispatch({ type: 'setField', update })
  }, [])

  const next = useCallback(() => dispatch({ type: 'next' }), [])
  const back = useCallback(() => dispatch({ type: 'back' }), [])
  const submitStart = useCallback(() => dispatch({ type: 'submitStart' }), [])
  const submitSuccess = useCallback(() => dispatch({ type: 'submitSuccess' }), [])
  const submitError = useCallback(
    (error: string) => dispatch({ type: 'submitError', error }),
    [],
  )

  return {
    state,
    setField,
    next,
    back,
    submitStart,
    submitSuccess,
    submitError,
    canAdvance: canAdvance(state),
  }
}
