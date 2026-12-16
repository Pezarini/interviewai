'use client'

import * as React from 'react'
import { Eye, EyeOff } from 'lucide-react'

import { Input, type InputProps } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type PasswordInputProps = Omit<InputProps, 'type' | 'rightSlot'>

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ ...props }, ref) => {
    const [visible, setVisible] = React.useState(false)

    return (
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        rightSlot={
          <button
            type="button"
            aria-pressed={visible}
            aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
            onClick={() => setVisible((v) => !v)}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-md text-subtle-foreground transition-colors',
              'hover:text-foreground focus-visible:text-foreground',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background'
            )}
          >
            {visible ? (
              <EyeOff className="h-4 w-4 transition-transform duration-200" />
            ) : (
              <Eye className="h-4 w-4 transition-transform duration-200" />
            )}
          </button>
        }
        {...props}
      />
    )
  }
)
PasswordInput.displayName = 'PasswordInput'

export { PasswordInput }
