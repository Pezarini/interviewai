import * as React from 'react'

import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'

type FormFieldProps = {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: React.ReactNode
  className?: string
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: FormFieldProps) {
  const descriptionId = error
    ? `${htmlFor}-error`
    : hint
      ? `${htmlFor}-hint`
      : undefined

  return (
    <div className={cn('group flex flex-col gap-2', className)}>
      <Label
        htmlFor={htmlFor}
        className="group-focus-within:text-primary-soft"
      >
        {label}
      </Label>
      {React.isValidElement(children)
        ? React.cloneElement(children as React.ReactElement<any>, {
            id: htmlFor,
            'aria-invalid': error ? true : undefined,
            'aria-describedby': descriptionId,
          })
        : children}
      {error ? (
        <p
          id={descriptionId}
          role="alert"
          className="text-xs text-danger"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={descriptionId} className="text-xs text-subtle-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
