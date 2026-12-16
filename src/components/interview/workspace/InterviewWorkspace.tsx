'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { InterviewSession } from '@/lib/service/types'
import { getInterviewTemplate } from '@/lib/interview/templates'
import {
  selectChatMessages,
  selectProgressPercent,
  selectScenario,
  selectTopicTimeline,
  type ChatMessage,
  type ScenarioContent,
  type TimelineItem,
} from '@/lib/interview/selectors'
import { WorkspaceTopBar } from './WorkspaceTopBar'
import { SidePanels } from './SidePanels'
import { ConversationPane } from './ConversationPane'
import { PauseOverlay } from './PauseOverlay'

export type SubmitPayload = {
  text: string
  code?: { language: string; code: string }
}

export type SubmitHandler = (payload: SubmitPayload) => Promise<{
  /** When true, the workspace knows the session is complete and won't expect further input. */
  done?: boolean
}>

interface InterviewWorkspaceProps {
  session: InterviewSession
  onSubmit: SubmitHandler
  onEnd?: () => void
  endLoading?: boolean
  onSeeScenarioDetails?: () => void
}

type Phase = 'idle' | 'thinking' | 'streaming'

const THINKING_MIN_MS = 600
const THINKING_MAX_MS = 1200

export function InterviewWorkspace({
  session,
  onSubmit,
  onEnd,
  endLoading,
  onSeeScenarioDetails,
}: InterviewWorkspaceProps) {
  const template = useMemo(
    () => getInterviewTemplate(session.interviewType),
    [session.interviewType],
  )

  // Header: prefer backend-provided role/seniority; fall back to template title.
  // Badge composed inline (frontend has no business reformatting prose).
  const headerTitle = session.roleLabel?.trim()
    ? `Entrevista · ${session.roleLabel.trim()}`
    : template.title
  const headerBadge = composeBadge(
    session.seniorityLabel,
    session.roleLabel,
  )

  // Scenario: prefer backend-provided brief; fall back to template scenario.
  const scenario: ScenarioContent = useMemo(() => {
    const brief = session.scenarioBrief
    if (brief && brief.description?.trim()) {
      return {
        description: brief.description.trim(),
        requirements: brief.requirements ?? [],
      }
    }
    return selectScenario(session)
  }, [session])

  // Timeline: prefer backend-provided sectionPlan; fall back to template via selector.
  const timeline: TimelineItem[] = useMemo(() => {
    if (session.sectionPlan && session.sectionPlan.length > 0) {
      return buildTimelineFromSections(session, session.sectionPlan)
    }
    return selectTopicTimeline(session)
  }, [session])

  const baseMessages = useMemo(() => selectChatMessages(session), [session])
  const baseMessagesRef = useRef(baseMessages)
  useEffect(() => {
    baseMessagesRef.current = baseMessages
  }, [baseMessages])

  const progressPercent = useMemo(
    () => selectProgressPercent(session),
    [session],
  )

  const currentSectionIndex = Math.max(
    0,
    timeline.findIndex((item) => item.state === 'current'),
  )

  const [pause, setPause] = useState<{
    paused: boolean
    pausedAt: number | null
    accMs: number
  }>({ paused: false, pausedAt: null, accMs: 0 })

  const [phase, setPhase] = useState<Phase>('idle')
  const [optimisticMessages, setOptimisticMessages] = useState<ChatMessage[]>([])

  const togglePause = useCallback(() => {
    setPause((prev) => {
      const now = Date.now()
      if (prev.paused && prev.pausedAt != null) {
        return {
          paused: false,
          pausedAt: null,
          accMs: prev.accMs + (now - prev.pausedAt),
        }
      }
      return { paused: true, pausedAt: now, accMs: prev.accMs }
    })
  }, [])

  const handleSubmit = useCallback(
    async (payload: SubmitPayload) => {
      if (phase !== 'idle' || pause.paused) return

      const composedText = composeUserText(payload)
      if (!composedText) return

      const userOptimistic: ChatMessage = {
        id: `optim-user-${Date.now()}`,
        role: 'user',
        text: composedText,
        status: 'pending',
      }
      setOptimisticMessages((prev) => [...prev, userOptimistic])
      setPhase('thinking')

      const thinkingDelay =
        THINKING_MIN_MS +
        Math.random() * (THINKING_MAX_MS - THINKING_MIN_MS)

      const [, result] = await Promise.all([
        wait(thinkingDelay),
        onSubmit(payload).catch((err: unknown) => {
          console.error('Interview submit failed', err)
          return { done: false } as Awaited<ReturnType<SubmitHandler>>
        }),
      ])

      setOptimisticMessages([])

      if (result?.done) {
        setPhase('idle')
        return
      }

      // If the session now exposes a pending current question, stream it in.
      // Otherwise return to idle (e.g. backend returned no new question).
      const hasNewQuestion = baseMessagesRef.current.some(
        (m) => m.isCurrentQuestion,
      )
      setPhase(hasNewQuestion ? 'streaming' : 'idle')
    },
    [phase, pause.paused, onSubmit],
  )

  const handleStreamDone = useCallback(() => {
    setPhase('idle')
  }, [])

  // During thinking, hide the freshly-arrived currentQuestion so it doesn't
  // flash in before the streaming animation starts.
  const messages = useMemo<ChatMessage[]>(() => {
    const base =
      phase === 'thinking'
        ? baseMessages.filter((m) => !m.isCurrentQuestion)
        : baseMessages
    return [...base, ...optimisticMessages]
  }, [baseMessages, optimisticMessages, phase])

  // While streaming, target the real currentQuestion message so it animates
  // in-place — no synthetic message, no remount when streaming completes.
  const streamingMessageId = useMemo(() => {
    if (phase !== 'streaming') return null
    const current = baseMessages.find((m) => m.isCurrentQuestion)
    return current?.id ?? null
  }, [phase, baseMessages])

  return (
    <div className="relative flex flex-col min-h-screen -mx-4 -my-6 sm:-mx-6 sm:-my-8 lg:-mx-8">
      <WorkspaceTopBar
        title={headerTitle}
        badge={headerBadge}
        startedAt={session.startedAt}
        paused={pause.paused}
        accumulatedPauseMs={pause.accMs}
        onPauseToggle={togglePause}
        onEnd={onEnd}
        endLoading={endLoading}
      />

      <div className="flex-1 grid items-stretch grid-cols-1 gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 lg:px-6 lg:py-6">
        <div className="relative h-full">
          <ConversationPane
            messages={messages}
            persona={template.persona}
            streamingMessageId={streamingMessageId}
            isThinking={phase === 'thinking'}
            onStreamDone={handleStreamDone}
            composerDisabled={pause.paused || phase !== 'idle'}
            submitting={phase !== 'idle'}
            onSubmit={handleSubmit}
            className="h-full"
          />
          <PauseOverlay open={pause.paused} onResume={togglePause} />
        </div>

        <SidePanels
          timeline={timeline}
          progressPercent={progressPercent}
          currentSectionIndex={currentSectionIndex}
          totalSections={timeline.length}
          scenario={scenario}
          onSeeScenarioDetails={onSeeScenarioDetails}
        />
      </div>
    </div>
  )
}

function composeBadge(
  seniorityLabel?: string | null,
  roleLabel?: string | null,
): string | null {
  const seniority = seniorityLabel?.trim() || null
  const role = roleLabel?.trim() || null
  if (seniority && role) return `${seniority} · ${role}`
  return seniority || role || null
}

function buildTimelineFromSections(
  session: InterviewSession,
  sections: Array<{ slug: string; label: string }>,
): TimelineItem[] {
  const total = Math.max(1, session.progress.totalTurns)
  const answered = Math.max(0, session.progress.answeredTurns)
  const ratio = Math.min(1, answered / total)
  const currentIndex = Math.min(
    sections.length - 1,
    Math.floor(ratio * sections.length),
  )

  return sections.map((section, idx) => {
    const state =
      idx < currentIndex
        ? 'done'
        : idx === currentIndex
          ? 'current'
          : 'upcoming'
    return {
      slug: section.slug,
      label: section.label,
      state,
      elapsedMs: state === 'upcoming' ? null : 0,
    }
  })
}

function composeUserText(payload: SubmitPayload): string {
  const text = payload.text?.trim() ?? ''
  if (!payload.code) return text
  const fenced = `\n\n\`\`\`${payload.code.language}\n${payload.code.code}\n\`\`\``
  return text ? text + fenced : fenced.trim()
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
