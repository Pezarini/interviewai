'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle } from 'lucide-react'

import { Reveal } from '@/components/motion/reveal'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DashboardHero } from '@/components/dashboard/DashboardHero'
import { PerformanceHeroCard } from '@/components/dashboard/PerformanceHeroCard'
import { ActivityCard } from '@/components/dashboard/ActivityCard'
import { RecentInterviews } from '@/components/dashboard/RecentInterviews'
import { NextFocusCard } from '@/components/dashboard/NextFocusCard'
import { CompetenciesCard } from '@/components/dashboard/CompetenciesCard'
import { InsightStrip } from '@/components/dashboard/InsightStrip'
import { OnboardingModal } from '@/components/onboarding/OnboardingModal'
import { checkAuth } from '@/lib/auth-helpers'
import { getAuthEmail } from '@/lib/auth'
import { emailToDisplayName } from '@/lib/format/greeting'
import { api } from '@/lib/service/client'
import { useDashboardData } from '@/hooks/use-dashboard-data'
import { deriveReadiness } from '@/lib/analytics/derive-readiness'

export default function DashboardPage() {
  const router = useRouter()
  const { data, loading, error, refetch } = useDashboardData()
  const [showOnboarding, setShowOnboarding] = useState(false)

  useEffect(() => {
    if (!checkAuth()) {
      router.push('/auth/signin')
      return
    }
    api.onboarding
      .checkOnboardingStatus()
      .then(({ hasProfile }) => setShowOnboarding(!hasProfile))
      .catch(() => {
      })
  }, [router])

  const displayName = useMemo(() => emailToDisplayName(getAuthEmail()), [])
  const readiness = useMemo(() => deriveReadiness(data.sessions), [data.sessions])

  if (loading) {
    return <DashboardSkeleton />
  }

  if (error && data.sessions.length === 0) {
    return <DashboardError onRetry={refetch} message={error} />
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <Reveal>
        <DashboardHero
          name={displayName}
          streak={data.metrics.streak}
        />
      </Reveal>

      <Reveal delay={0.05}>
        <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
          <div className="order-1 grid gap-4 sm:grid-cols-2 lg:col-span-8 lg:gap-6">
            <PerformanceHeroCard kpis={data.metrics.kpis} />
            <ActivityCard kpis={data.metrics.kpis} />
          </div>
          <div className="order-2 space-y-4 lg:col-span-4 lg:row-span-2">
            <NextFocusCard
              recommendation={data.metrics.recommendation}
              focusArea={data.metrics.focusArea}
              hasActiveSession={!!data.activeSession}
            />
            <CompetenciesCard
              strengths={readiness.strengths}
              weaknesses={readiness.weaknesses}
            />
          </div>
          <RecentInterviews
            sessions={data.metrics.recents}
            className="order-3 lg:col-span-8"
          />
        </div>
      </Reveal>

      <Reveal delay={0.15}>
        <InsightStrip text={data.insightOfTheDay} />
      </Reveal>

      {showOnboarding && (
        <OnboardingModal
          onComplete={() => {
            setShowOnboarding(false)
            void refetch()
          }}
          onDismiss={() => setShowOnboarding(false)}
        />
      )}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 sm:space-y-8">
      <Skeleton className="h-44 w-full" />
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="order-1 grid gap-4 sm:grid-cols-2 lg:col-span-8 lg:gap-6">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
        <div className="order-2 space-y-4 lg:col-span-4 lg:row-span-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
        </div>
        <Skeleton className="order-3 h-64 lg:col-span-8" />
      </div>
      <Skeleton className="h-16 w-full" />
    </div>
  )
}

function DashboardError({ onRetry, message }: { onRetry: () => void; message: string }) {
  return (
    <Card tone="surface" className="p-8 flex flex-col items-center gap-3 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger/10 text-danger">
        <AlertCircle className="h-5 w-5" aria-hidden />
      </div>
      <h2 className="text-base font-semibold text-foreground">
        Não foi possível carregar o dashboard
      </h2>
      <p className="text-sm text-muted-foreground max-w-md">{message}</p>
      <Button onClick={onRetry}>Tentar novamente</Button>
    </Card>
  )
}
