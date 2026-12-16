import { MessageCodeBlock } from './MessageCodeBlock'

interface MessageContentProps {
  text: string
  /** When provided, replaces internal streaming/static text rendering for the prose portion. */
  renderProse?: (text: string) => React.ReactNode
}

interface ParsedSegment {
  kind: 'prose' | 'code'
  text: string
  language?: string
}

const FENCE_RE = /```([\w+-]*)\n([\s\S]*?)```/g

export function parseMessageSegments(input: string): ParsedSegment[] {
  if (!input) return []
  const segments: ParsedSegment[] = []
  let lastIndex = 0
  for (const match of input.matchAll(FENCE_RE)) {
    const start = match.index ?? 0
    if (start > lastIndex) {
      const prose = input.slice(lastIndex, start).trim()
      if (prose) segments.push({ kind: 'prose', text: prose })
    }
    segments.push({
      kind: 'code',
      language: match[1] || undefined,
      text: match[2].trim(),
    })
    lastIndex = start + match[0].length
  }
  if (lastIndex < input.length) {
    const tail = input.slice(lastIndex).trim()
    if (tail) segments.push({ kind: 'prose', text: tail })
  }
  if (segments.length === 0) {
    segments.push({ kind: 'prose', text: input })
  }
  return segments
}

export function MessageContent({ text, renderProse }: MessageContentProps) {
  const segments = parseMessageSegments(text)
  return (
    <div className="space-y-3">
      {segments.map((seg, idx) =>
        seg.kind === 'code' ? (
          <MessageCodeBlock key={idx} language={seg.language} code={seg.text} />
        ) : (
          <div
            key={idx}
            className="whitespace-pre-wrap text-sm leading-relaxed"
          >
            {renderProse ? renderProse(seg.text) : seg.text}
          </div>
        ),
      )}
    </div>
  )
}
