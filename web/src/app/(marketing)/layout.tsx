import { notFound } from 'next/navigation'
import { MARKETING_ENABLED } from '@/lib/flags'

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  if (!MARKETING_ENABLED) notFound()

  return (
    <div className="min-h-screen bg-background text-foreground">
      {children}
    </div>
  )
}
