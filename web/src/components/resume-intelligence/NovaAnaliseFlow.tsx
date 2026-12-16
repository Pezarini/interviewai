'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { OnboardingProgress } from '@/components/onboarding/OnboardingProgress'
import { api } from '@/lib/service/client'
import type {
  RiSeniority,
  RiWorkModel,
} from '@/lib/service/resume-intelligence.types'
import { StepIntro } from './StepIntro'
import { StepOpportunity } from './StepOpportunity'
import { StepResume } from './StepResume'
import {
  NOVA_ANALISE_TOTAL_STEPS,
  useNovaAnaliseFlow,
} from './use-nova-analise-flow'

const STEP_TITLES: Record<number, string> = {
  1: 'Nova análise',
  2: 'Adicionar oportunidade',
  3: 'Adicionar currículo',
}

export function NovaAnaliseFlow() {
  const router = useRouter()
  const { state, dispatch, setText, canAdvance } = useNovaAnaliseFlow()

  // Carrega a lista de currículos já enviados ao entrar no passo 3.
  React.useEffect(() => {
    if (state.step !== 3 || state.documents.length > 0 || state.documentsLoading) {
      return
    }

    let cancelled = false
    dispatch({ type: 'documentsLoadStart' })
    api.resumeIntelligence.documents
      .list()
      .then((documents) => {
        if (!cancelled) dispatch({ type: 'documentsLoaded', documents })
      })
      .catch((error: Error) => {
        if (!cancelled) {
          dispatch({
            type: 'documentsLoadError',
            error: error.message || 'Não foi possível carregar seus currículos.',
          })
        }
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.step])

  const handleSuggest = async () => {
    dispatch({ type: 'suggestStart' })
    try {
      const fields = await api.resumeIntelligence.opportunities.suggestFields(
        state.description.trim(),
      )
      dispatch({ type: 'suggestSuccess', fields })
    } catch {
      // Sugestão é conveniência — falha nunca bloqueia o fluxo.
      dispatch({
        type: 'suggestError',
        error:
          'Não foi possível sugerir os campos agora. Preencha manualmente e continue.',
      })
    }
  }

  const optionalFields = () => ({
    ...(state.company.trim() && { company: state.company.trim() }),
    ...(state.roleTitle.trim() && { roleTitle: state.roleTitle.trim() }),
    ...(state.seniority && { seniority: state.seniority as RiSeniority }),
    ...(state.workModel && { workModel: state.workModel as RiWorkModel }),
    ...(state.location.trim() && { location: state.location.trim() }),
  })

  const handleAdvanceFromOpportunity = async () => {
    dispatch({ type: 'submitStart' })
    try {
      if (state.opportunityId) {
        await api.resumeIntelligence.opportunities.update(
          state.opportunityId,
          optionalFields(),
        )
        dispatch({ type: 'opportunitySaved', id: state.opportunityId })
      } else {
        const opportunity = await api.resumeIntelligence.opportunities.create({
          description: state.description.trim(),
          ...optionalFields(),
        })
        dispatch({ type: 'opportunitySaved', id: opportunity.id })
      }
      dispatch({ type: 'next' })
    } catch (error) {
      dispatch({
        type: 'submitError',
        error:
          error instanceof Error
            ? error.message
            : 'Não foi possível salvar a oportunidade.',
      })
    }
  }

  const handleUpload = async (file: File) => {
    dispatch({ type: 'uploadStart' })
    try {
      const document = await api.resumeIntelligence.documents.upload(file)
      dispatch({ type: 'uploadSuccess', document })
    } catch (error) {
      dispatch({
        type: 'uploadError',
        error:
          error instanceof Error
            ? error.message
            : 'Não foi possível enviar o currículo.',
      })
    }
  }

  const handleStartAnalysis = async () => {
    if (!state.opportunityId || !state.selectedDocumentId) return

    dispatch({ type: 'submitStart' })
    try {
      const analysis = await api.resumeIntelligence.analyses.create({
        jobOpportunityId: state.opportunityId,
        resumeDocumentId: state.selectedDocumentId,
      })
      router.push(`/resume-intelligence/analises/${analysis.id}`)
    } catch (error) {
      dispatch({
        type: 'submitError',
        error:
          error instanceof Error
            ? error.message
            : 'Não foi possível iniciar a análise.',
      })
    }
  }

  const handlePrimaryAction = () => {
    if (state.step === 1) {
      dispatch({ type: 'next' })
    } else if (state.step === 2) {
      void handleAdvanceFromOpportunity()
    } else {
      void handleStartAnalysis()
    }
  }

  const primaryLabel =
    state.step === 1
      ? 'Começar análise'
      : state.step === 2
        ? state.saving
          ? 'Salvando…'
          : 'Continuar com esta oportunidade'
        : state.saving
          ? 'Iniciando…'
          : 'Gerar diagnóstico'

  return (
    <div className="mx-auto max-w-3xl space-y-8 py-8">
      <header className="space-y-4">
        <nav className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link
            href="/resume-intelligence"
            className="transition-colors hover:text-foreground"
          >
            Resume Intelligence
          </Link>
          <span aria-hidden>›</span>
          <span className="text-foreground">{STEP_TITLES[state.step]}</span>
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {STEP_TITLES[state.step]}
        </h1>
        <OnboardingProgress total={NOVA_ANALISE_TOTAL_STEPS} current={state.step} />
      </header>

      <AnimatePresence mode="wait">
        <motion.div
          key={state.step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {state.step === 1 && <StepIntro />}
          {state.step === 2 && (
            <StepOpportunity
              state={state}
              onTextChange={setText}
              onSeniorityChange={(value) => dispatch({ type: 'setSeniority', value })}
              onWorkModelChange={(value) => dispatch({ type: 'setWorkModel', value })}
              onSuggest={() => void handleSuggest()}
            />
          )}
          {state.step === 3 && (
            <StepResume
              state={state}
              onFile={(file) => void handleUpload(file)}
              onInvalidFile={(reason) =>
                dispatch({ type: 'uploadError', error: reason })
              }
              onSelectDocument={(id) => dispatch({ type: 'selectDocument', id })}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {state.error && (
        <p
          role="alert"
          className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {state.error}
        </p>
      )}

      <footer className="flex items-center justify-between border-t border-border pt-6">
        {state.step === 1 ? (
          <Button variant="ghost" asChild>
            <Link href="/resume-intelligence">Cancelar</Link>
          </Button>
        ) : (
          <Button
            variant="ghost"
            onClick={() => dispatch({ type: 'back' })}
            disabled={state.saving}
          >
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
            Voltar
          </Button>
        )}

        <Button onClick={handlePrimaryAction} disabled={!canAdvance}>
          {primaryLabel}
          <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
        </Button>
      </footer>
    </div>
  )
}
