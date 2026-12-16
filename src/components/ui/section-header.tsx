import { cn } from '@/lib/utils'

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = 'center',
  className,
  as: Heading = 'h2',
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  align?: 'center' | 'start'
  className?: string
  /**
   * `h2` serve o caso comum: uma seção dentro de uma página que já tem `h1`.
   * Quando este cabeçalho É o título da página, passe `h1` — uma página sem
   * `h1` é falha de acessibilidade, e a aparência não muda.
   */
  as?: 'h1' | 'h2'
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4',
        align === 'center'
          ? 'items-center text-center mx-auto max-w-3xl'
          : 'items-start text-left max-w-2xl',
        className
      )}
    >
      {eyebrow}
      <Heading className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-foreground text-balance">
        {title}
      </Heading>
      {description && (
        <p className="text-base sm:text-lg text-muted-foreground text-balance">
          {description}
        </p>
      )}
    </div>
  )
}
