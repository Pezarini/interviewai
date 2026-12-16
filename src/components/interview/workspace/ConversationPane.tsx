'use client'

import { Volume2, MoreHorizontal } from 'lucide-react'
import { motion } from 'framer-motion'

import type { ChatMessage } from '@/lib/interview/selectors'
import type { InterviewPersona } from '@/lib/interview/templates'
import { cn } from '@/lib/utils'

import { InterviewerAvatar } from './InterviewerAvatar'
import { MessageList } from './MessageList'
import { ComposerDock } from './ComposerDock'
import { BRAND } from '@/lib/brand'

interface ConversationPaneProps {
  messages: ChatMessage[]
  persona: InterviewPersona
  streamingMessageId?: string | null
  isThinking?: boolean
  onStreamDone?: () => void
  composerDisabled?: boolean
  submitting?: boolean
  onSubmit: (payload: { text: string; code?: { language: string; code: string } }) => void
  className?: string
}

const WAVEFORM_BARS = [0.45, 0.75, 1, 0.6, 0.35]

function AudioWaveform() {
  return (
    <div className="flex items-end justify-center gap-[3px] h-2 mt-1">
      {WAVEFORM_BARS.map((scale, i) => (
        <motion.span
          key={i}
          className="w-1 rounded-full bg-primary"
          style={{ height: '16px', transformOrigin: 'bottom' }}
          animate={{ scaleY: [scale, 1, scale] }}
          transition={{
            duration: 0.9,
            repeat: Infinity,
            delay: i * 0.12,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  )
}

function InterviewerProfileHeader({ persona }: { persona: InterviewPersona }) {
  return (
    <div className="flex items-center gap-3 border-b border-border px-5 py-2.5 shrink-0">
      <div className="flex flex-col items-center shrink-0">
        <InterviewerAvatar name={persona.name} src={persona.avatarSrc} size="md" />
        <AudioWaveform />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-foreground text-sm">{persona.name}</span>
          <span className="inline-flex items-center gap-1 text-xs text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
            Online
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 truncate">· {persona.role}</p>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          aria-label="Volume"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-elevated hover:text-foreground transition-colors"
        >
          <Volume2 className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Mais opções"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-elevated hover:text-foreground transition-colors"
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  )
}

export function ConversationPane({
  messages,
  persona,
  streamingMessageId,
  isThinking,
  onStreamDone,
  composerDisabled,
  submitting,
  onSubmit,
  className,
}: ConversationPaneProps) {
  return (
    <section
      aria-label={`Conversa com a ${BRAND.name}`}
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card',
        className,
      )}
    >
      <InterviewerProfileHeader persona={persona} />

      <MessageList
        messages={messages}
        persona={persona}
        streamingMessageId={streamingMessageId}
        isThinking={isThinking}
        onStreamDone={onStreamDone}
        className="flex-1 min-h-0"
      />

      <div className="border-t border-border p-4 shrink-0">
        <ComposerDock
          disabled={composerDisabled}
          submitting={submitting}
          onSubmit={onSubmit}
        />
      </div>
    </section>
  )
}
