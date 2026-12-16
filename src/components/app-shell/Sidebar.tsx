'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'

import { cn } from '@/lib/utils'
import { BRAND } from '@/lib/brand'
import { Logo } from '@/components/ui/logo'
import { navGroups } from './nav-config'
import { ProPlanCard } from './ProPlanCard'
import { UserMenuCard } from './UserMenuCard'

interface SidebarProps {
  user: { name: string; subtitle?: string }
  className?: string
  onNavigate?: () => void
  instanceId?: string
}

export function Sidebar({ user, className, onNavigate, instanceId }: SidebarProps) {
  const pathname = usePathname() || '/'

  return (
    <aside
      className={cn(
        'flex h-full w-60 shrink-0 flex-col gap-6 border-r border-border bg-surface px-4 py-5',
        className
      )}
    >
      <Link
        href="/dashboard"
        className="flex items-center px-2"
        onClick={onNavigate}
        aria-label={BRAND.name}
      >
        <Logo withWordmark size={28} />
      </Link>

      <nav className="flex-1 space-y-5">
        {navGroups.map((group) => (
          <div key={group.id} className="space-y-1">
            {group.label && (
              <p className="px-3 pb-1 text-[10px] font-medium uppercase tracking-[0.14em] text-subtle-foreground">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(item.href + '/')
                const Icon = item.icon
                return (
                  <li key={item.slug}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                        active
                          ? 'bg-elevated text-foreground'
                          : item.badge
                            ? 'text-muted-foreground/70 hover:text-foreground hover:bg-elevated/60'
                            : 'text-muted-foreground hover:text-foreground hover:bg-elevated/60'
                      )}
                      aria-current={active ? 'page' : undefined}
                    >
                      {active && (
                        <motion.span
                          layoutId={`sidebar-active-rail-${instanceId ?? 'default'}`}
                          className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-0.5 rounded-r-full bg-primary"
                          transition={{ type: 'spring', stiffness: 350, damping: 32 }}
                        />
                      )}
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span className="flex min-w-0 flex-col leading-tight">
                        <span className="truncate">{item.label}</span>
                        {item.badge && (
                          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-subtle-foreground">
                            {item.badge}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-3">
        <ProPlanCard />
        <UserMenuCard name={user.name} subtitle={user.subtitle} />
      </div>
    </aside>
  )
}
