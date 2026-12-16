'use client'

import { Check } from 'lucide-react'
import { motion } from 'framer-motion'

import { MessageContent } from './message-content'

interface UserMessageProps {
  text: string
  status?: 'delivered' | 'pending'
  timestamp?: string
}

export function UserMessage({
  text,
  status = 'delivered',
  timestamp,
}: UserMessageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="flex justify-end"
    >
      <div className="max-w-[80%] space-y-1">
        <div className="rounded-2xl rounded-tr-md border border-primary/30 bg-primary/15 px-4 py-3 text-foreground shadow-card">
          <MessageContent text={text} />
        </div>
      </div>
    </motion.div>
  )
}
