import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const inputWrapperVariants = cva(
  'group relative flex items-center gap-2 rounded-lg border bg-surface px-3 transition-shadow duration-150 ease-out focus-within:shadow-input-focus',
  {
    variants: {
      state: {
        default:
          'border-border hover:border-border-strong focus-within:border-primary/60',
        error:
          'border-danger/60 focus-within:border-danger focus-within:shadow-[0_0_0_1px_hsl(var(--danger)/0.6),0_0_0_4px_hsl(var(--danger)/0.15)]',
      },
      inputSize: {
        default: 'h-11',
        lg: 'h-12',
      },
    },
    defaultVariants: { state: 'default', inputSize: 'default' },
  }
)

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputWrapperVariants> {
  leftIcon?: React.ReactNode
  rightSlot?: React.ReactNode
  wrapperClassName?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      wrapperClassName,
      state,
      inputSize,
      leftIcon,
      rightSlot,
      type = 'text',
      ...props
    },
    ref
  ) => {
    return (
      <div
        className={cn(
          inputWrapperVariants({ state, inputSize }),
          wrapperClassName
        )}
      >
        {leftIcon && (
          <span className="flex h-5 w-5 shrink-0 items-center justify-center text-subtle-foreground transition-colors group-focus-within:text-primary-soft">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          type={type}
          className={cn(
            'peer h-full w-full bg-transparent text-[16px] md:text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-60',
            className
          )}
          {...props}
        />
        {rightSlot && <span className="flex shrink-0 items-center">{rightSlot}</span>}
      </div>
    )
  }
)
Input.displayName = 'Input'

export { Input, inputWrapperVariants }
