'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'

import { StreamingText } from './StreamingText'
import { MessageCodeBlock } from './MessageCodeBlock'
import { parseMessageSegments } from './message-content'

interface AiMessageProps {
  text: string
  personaName: string
  personaRole: string
  personaAvatarSrc?: string | null
  streaming?: boolean
  onStreamDone?: () => void
  timestamp?: string
}

export function AiMessage({
  text,
  streaming = false,
  onStreamDone,
  timestamp,
}: AiMessageProps) {
  const segments = useMemo(() => parseMessageSegments(text), [text])
  const proseText = useMemo(
    () =>
      segments
        .filter((s) => s.kind === 'prose')
        .map((s) => s.text)
        .join('\n\n'),
    [segments],
  )
  const codeSegments = useMemo(
    () => segments.filter((s) => s.kind === 'code'),
    [segments],
  )

  const [proseDone, setProseDone] = useState(!streaming)

  const handleProseDone = () => {
    setProseDone(true)
    if (codeSegments.length === 0) {
      onStreamDone?.()
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-1"
    >
      <div className="max-w-[88%] rounded-2xl rounded-tl-md border border-border bg-elevated px-4 py-3 text-foreground shadow-card">
        <div className="space-y-3">
          <div className="whitespace-pre-wrap text-sm leading-relaxed">
            {streaming ? (
              <StreamingText text={proseText} onDone={handleProseDone} />
            ) : (
              proseText
            )}
          </div>

          {proseDone &&
            codeSegments.map((seg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.08 }}
                onAnimationComplete={
                  idx === codeSegments.length - 1 ? onStreamDone : undefined
                }
              >
                <MessageCodeBlock language={seg.language} code={seg.text} />
              </motion.div>
            ))}
        </div>
      </div>

      {timestamp && (
        <p className="text-[11px] text-subtle-foreground">{timestamp}</p>
      )}
    </motion.div>
  )
}
