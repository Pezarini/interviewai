'use client'

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

import { Sidebar } from './Sidebar'
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll'
import { motionTokens } from '@/lib/motion'

interface MobileSidebarSheetProps {
  open: boolean
  onClose: () => void
  user: { name: string; subtitle?: string }
}

export function MobileSidebarSheet({ open, onClose, user }: MobileSidebarSheetProps) {
  useLockBodyScroll(open)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
          id="mobile-sidebar"
        >
          <motion.div
            className="absolute inset-0 bg-background/70 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: motionTokens.backdropOpen }}
            exit={{ opacity: 0, transition: motionTokens.backdropClose }}
            onClick={onClose}
            aria-hidden
          />
          <motion.aside
            className="absolute left-0 top-0 h-full"
            initial={{ x: '-100%' }}
            animate={{ x: 0, transition: motionTokens.panelOpen }}
            exit={{ x: '-100%', transition: motionTokens.panelClose }}
          >
            <Sidebar user={user} instanceId="mobile" onNavigate={onClose} />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
