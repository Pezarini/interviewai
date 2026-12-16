'use client'

import * as React from 'react'

import { Button } from '@/components/ui/button'
import { GoogleIcon } from '@/components/ui/icons/google'

export function GoogleAuthButton() {
  const [hint, setHint] = React.useState(false)
  const timeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    },
    []
  )

  const handleClick = () => {
    setHint(true)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => setHint(false), 3000)
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="secondary"
        size="lg"
        className="w-full"
        onClick={handleClick}
      >
        <GoogleIcon className="h-5 w-5" />
        Entrar com o Google
      </Button>
      {hint && (
        <p
          role="status"
          className="text-center text-xs text-subtle-foreground"
        >
          Login com Google chega em breve.
        </p>
      )}
    </div>
  )
}
