'use client'

import { ReactNode, useState } from 'react'

import { Sidebar } from './Sidebar'
import { MobileSidebarSheet } from './MobileSidebarSheet'
import { MobileTopBar } from './MobileTopBar'

interface AppShellProps {
  user: { name: string; subtitle?: string }
  children: ReactNode
}

export function AppShell({ user, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="dark min-h-screen bg-background text-foreground overflow-x-clip">
      <div className="flex min-h-screen">
        <div className="hidden md:flex sticky top-0 h-screen">
          <Sidebar user={user} instanceId="desktop" />
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          <MobileTopBar
            onOpenMenu={() => setMobileOpen(true)}
            menuOpen={mobileOpen}
          />
          <main className="flex-1">
            <div className="mx-auto w-full max-w-screen-2xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
              {children}
            </div>
          </main>
        </div>
      </div>

      <MobileSidebarSheet
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        user={user}
      />
    </div>
  )
}
