import { useEffect } from 'react'

export function useLockBodyScroll(active: boolean) {
  useEffect(() => {
    if (!active) return
    const prevOverflow = document.body.style.overflow
    const prevWidth = document.body.style.width
    // `width: 100%` prevents scrollbar-gutter shift (desktop) and
    // safe-area reflow (iOS) when overflow flips to hidden.
    document.body.style.overflow = 'hidden'
    document.body.style.width = '100%'
    return () => {
      document.body.style.overflow = prevOverflow
      document.body.style.width = prevWidth
    }
  }, [active])
}
