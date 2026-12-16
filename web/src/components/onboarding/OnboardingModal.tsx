'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { durations as motionDurations, easeOutExpo } from '@/lib/motion'
import { api } from '@/lib/service/client'
import { toApiPayload } from '@/lib/onboarding/mapping'

import { OnboardingProgress } from './OnboardingProgress'
import { StepObjective } from './StepObjective'
import { StepProfile } from './StepProfile'
import { StepPractice } from './StepPractice'
import { StepReady } from './StepReady'
import { useOnboardingFlow } from './use-onboarding-flow'

const TOTAL_STEPS = 4

type OnboardingModalProps = {
  onComplete: () => void
  onDismiss?: () => void
}

/**
 * The modal is rendered via React Portal into `document.body` to escape the
 * `.legacy-light` wrapper that the dashboard layout currently applies. That
 * wrapper redefines the project's semantic CSS variables (--background,
 * --surface, --elevated, --foreground, etc.) to light values, which would
 * otherwise cascade into the modal and break its dark-navy premium look.
 *
 * When the dashboard is migrated to dark mode, `.legacy-light` can be removed
 * from app/dashboard/layout.tsx and this portal can either stay (no visual
 * change) or be removed without any other adjustment needed here.
 */
export function OnboardingModal({ onComplete, onDismiss }: OnboardingModalProps) {
  const reduce = useReducedMotion()
  const containerRef = React.useRef<HTMLDivElement>(null)
  const flow = useOnboardingFlow()
  const { state, setField, next, back, submitStart, submitSuccess, submitError, canAdvance } = flow
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  React.useEffect(() => {
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [])

  React.useEffect(() => {
    const node = containerRef.current
    if (!node) return
    const focusable = node.querySelector<HTMLElement>(
      'button, [href], input, [role="radio"], [tabindex]:not([tabindex="-1"])',
    )
    focusable?.focus()
  }, [state.step])

  const handleTrapFocus = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !containerRef.current) return
    const focusables = Array.from(
      containerRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), [role="radio"], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => !el.hasAttribute('aria-hidden'))
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    const active = document.activeElement as HTMLElement | null
    if (event.shiftKey && active === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const handleSubmit = async () => {
    submitStart()
    try {
      const payload = toApiPayload(state)
      await api.onboarding.completeOnboarding(payload)
      submitSuccess()
      onComplete()
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Não conseguimos salvar suas preferências. Tente novamente.'
      submitError(message)
    }
  }

  const renderStep = () => {
    switch (state.step) {
      case 1:
        return (
          <StepObjective
            value={state.goal}
            onSelect={(goal) => setField({ field: 'goal', value: goal })}
          />
        )
      case 2:
        return (
          <StepProfile
            role={state.role}
            seniority={state.seniority}
            stack={state.stack}
            onRoleChange={(role) => setField({ field: 'role', value: role })}
            onSeniorityChange={(seniority) => setField({ field: 'seniority', value: seniority })}
            onStackChange={(stack) => setField({ field: 'stack', value: stack })}
          />
        )
      case 3:
        return (
          <StepPractice
            interviewType={state.interviewType}
            aiIntensity={state.aiIntensity}
            duration={state.duration}
            onInterviewTypeChange={(value) => setField({ field: 'interviewType', value })}
            onAiIntensityChange={(value) => setField({ field: 'aiIntensity', value })}
            onDurationChange={(value) => setField({ field: 'duration', value })}
          />
        )
      case 4:
        return (
          <StepReady
            role={state.role}
            seniority={state.seniority}
            goal={state.goal}
            interviewType={state.interviewType}
            aiIntensity={state.aiIntensity}
            duration={state.duration}
            stack={state.stack}
            saving={state.saving}
            error={state.error}
            onStart={handleSubmit}
          />
        )
      default:
        return null
    }
  }

  const showFooter = state.step < 4

  const cardAnimation = reduce
    ? {}
    : {
        initial: { opacity: 0, scale: 0.98, y: 8 },
        animate: { opacity: 1, scale: 1, y: 0 },
        transition: { duration: motionDurations.medium, ease: easeOutExpo },
      }

  const stepAnimation = reduce
    ? { initial: false }
    : {
        initial: { opacity: 0, x: 12 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -12 },
        transition: { duration: motionDurations.short, ease: easeOutExpo },
      }

  if (!mounted) return null

  const modalNode = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      onKeyDown={handleTrapFocus}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-background/85 backdrop-blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-dots-faint bg-dots-22 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute left-1/2 top-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-[160px]',
          !reduce && 'animate-breathe',
        )}
      />

      <motion.div
        ref={containerRef}
        {...cardAnimation}
        className={cn(
          'relative z-10 flex w-full flex-col overflow-hidden bg-elevated text-foreground shadow-card ring-1 ring-primary/15',
          'h-[100dvh] max-h-[100dvh] sm:h-auto sm:max-h-[92dvh] sm:max-w-[860px] sm:rounded-2xl sm:border sm:border-border',
        )}
      >
        <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-border/50 bg-elevated/95 px-6 py-4 backdrop-blur sm:px-8 sm:py-5">
          <div className="flex-1">
            {state.step < 4 ? (
              <OnboardingProgress total={TOTAL_STEPS} current={state.step} />
            ) : (
              <span className="sr-only">Step final</span>
            )}
          </div>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Fechar onboarding"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-9 sm:py-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={state.step} {...stepAnimation}>
              {renderStep()}
            </motion.div>
          </AnimatePresence>
        </div>

        {showFooter && (
          <footer className="sticky bottom-0 z-10 flex items-center justify-between gap-3 border-t border-border/50 bg-elevated/95 px-6 py-4 backdrop-blur sm:px-8 sm:py-5">
            {state.step > 1 ? (
              <Button variant="ghost" size="lg" onClick={back}>
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Button>
            ) : (
              <span />
            )}
            <Button
              variant="default"
              size="lg"
              onClick={next}
              disabled={!canAdvance}
              className="bg-brand-gradient"
            >
              Continuar
              <ArrowRight className="h-4 w-4" />
            </Button>
          </footer>
        )}
      </motion.div>
    </div>
  )

  return createPortal(modalNode, document.body)
}
