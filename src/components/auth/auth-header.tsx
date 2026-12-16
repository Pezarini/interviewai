import * as React from 'react'

import { GradientText } from '@/components/ui/gradient-text'

type AuthHeaderProps = {
  title: React.ReactNode
  highlight?: string
  description?: React.ReactNode
}

export function AuthHeader({ title, highlight, description }: AuthHeaderProps) {
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <h1 className="text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl md:text-4xl">
        {title}
        {highlight && (
          <>
            {' '}
            <GradientText>{highlight}</GradientText>
            <span className="text-primary-soft">.</span>
          </>
        )}
      </h1>
      {description && (
        <p className="max-w-sm text-balance text-sm text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  )
}
