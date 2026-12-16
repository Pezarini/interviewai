'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

// The 4-step onboarding now lives as an OnboardingModal mounted by the dashboard
// when the user has no profile. This route exists only to redirect anyone
// landing on the legacy URL (bookmarks, old emails) to the dashboard, which
// will show the modal automatically.
export default function OnboardingPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/dashboard')
  }, [router])

  return null
}
