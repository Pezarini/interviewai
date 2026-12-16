'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown } from 'lucide-react'

import type { ChatMessage } from '@/lib/interview/selectors'
import type { InterviewPersona } from '@/lib/interview/templates'
import { cn } from '@/lib/utils'

import { AiMessage } from './AiMessage'
import { UserMessage } from './UserMessage'
import { TypingIndicator } from './TypingIndicator'

interface MessageListProps {
  messages: ChatMessage[]
  persona: InterviewPersona
  streamingMessageId?: string | null
  isThinking?: boolean
  onStreamDone?: () => void
  className?: string
}

export function MessageList({
  messages,
  persona,
  streamingMessageId,
  isThinking,
  onStreamDone,
  className,
}: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const [isAtBottom, setIsAtBottom] = useState(true)

  // Auto-scroll observer
  useEffect(() => {
    const el = bottomRef.current
    const root = scrollRef.current
    if (!el || !root) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setIsAtBottom(entry.isIntersecting)
      },
      { root, threshold: 0 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Auto-scroll to bottom when new messages arrive, only if user is already near bottom
  const messageCount = messages.length + (isThinking ? 1 : 0)
  useEffect(() => {
    if (!isAtBottom) return
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messageCount, isAtBottom])

  const visibleMessages = useMemo(() => messages, [messages])

  const handleScrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }

  return (
    <div className={cn('relative flex flex-col', className)}>
      <div
        ref={scrollRef}
        className="ws-msg-scroll flex-1 min-h-0 overflow-y-auto scroll-smooth px-5 py-5 space-y-5"
        aria-live="polite"
      >
        {visibleMessages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <UserMessage
                key={msg.id}
                text={msg.text}
                status={msg.status === 'pending' ? 'pending' : 'delivered'}
              />
            )
          }
          const isStreamingThisOne = streamingMessageId === msg.id
          return (
            <AiMessage
              key={msg.id}
              text={msg.text}
              personaName={persona.name}
              personaRole={persona.role}
              personaAvatarSrc={persona.avatarSrc}
              streaming={isStreamingThisOne}
              onStreamDone={isStreamingThisOne ? onStreamDone : undefined}
            />
          )
        })}

        {isThinking && (
          <div className="pl-12">
            <TypingIndicator name={persona.name} />
          </div>
        )}

        <div ref={bottomRef} className="h-4 w-full" />
      </div>

      {!isAtBottom && (
        <button
          type="button"
          onClick={handleScrollToBottom}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-foreground shadow-card hover:bg-elevated transition-colors"
        >
          <ArrowDown className="h-3 w-3" aria-hidden />
          Ir para o final
        </button>
      )}
    </div>
  )
}
