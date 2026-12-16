'use client'

import React from 'react'

interface ClosingNoteProps {
  note: string
}

/** The last thing the candidate reads — a coach's sign-off, not a verdict. */
export function ClosingNote({ note }: ClosingNoteProps) {
  if (!note) {
    return null
  }

  return (
    <div className="rounded-2xl bg-gradient-to-br from-primary-50 to-slate-50 border border-primary-100 px-5 py-5">
      <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
        {note}
      </p>
    </div>
  )
}
