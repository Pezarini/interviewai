import { Avatar } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface InterviewerAvatarProps {
  name: string
  src?: string | null
  size?: 'sm' | 'md' | 'lg'
  online?: boolean
  className?: string
}

export function InterviewerAvatar({
  name,
  src,
  size = 'md',
  online = true,
  className,
}: InterviewerAvatarProps) {
  return (
    <span className={cn('relative inline-block', className)}>
      <Avatar name={name} src={src ?? undefined} size={size} />
      {online && (
        <span
          className="absolute -bottom-0.5 -right-0.5 inline-flex h-2.5 w-2.5 items-center justify-center"
          aria-hidden
        >
          <span className="absolute inset-0 rounded-full bg-background" />
          <span className="absolute inset-[2px] rounded-full bg-success" />
        </span>
      )}
    </span>
  )
}
