import Link from 'next/link'
import { Container } from '@/components/ui/container'
import { Logo } from '@/components/ui/logo'
import { BRAND } from '@/lib/brand'
import { footerNav } from '@/data/landing'

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <Container size="wide" className="py-14 sm:py-20">
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:grid-cols-4">
          <div className="col-span-2 lg:col-span-2 flex flex-col gap-4">
            <Link href="/" aria-label={BRAND.name}>
              <Logo size={32} withWordmark />
            </Link>
          </div>

          {Object.entries(footerNav).map(([heading, links]) => (
            <div key={heading} className="flex flex-col gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle-foreground">
                {heading}
              </h3>
              <ul className="flex flex-col gap-2">
                {links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-subtle-foreground sm:flex-row sm:items-center">
          <span>
            © 2026 {BRAND.name} ·{' '}
            <a href={BRAND.repository} className="underline underline-offset-2 hover:text-foreground">
              AGPL-3.0
            </a>
          </span>
        </div>
      </Container>
    </footer>
  )
}
