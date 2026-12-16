import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { BRAND } from '@/lib/brand'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title: {
    default: `${BRAND.name} — ${BRAND.tagline}`,
    template: `%s · ${BRAND.name}`,
  },
  description:
    `A ${BRAND.name} constrói um entendimento contínuo sobre você a cada evidência. Feita para engenheiros — de júnior a staff+.`,
  applicationName: BRAND.name,
  keywords: [
    'inteligência profissional',
    'desenvolvimento profissional',
    'evolução de carreira',
    'engenharia de software',
    'prática deliberada',
    'system design',
  ],
  authors: [{ name: BRAND.name }],
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      `Cada entrevista fortalece continuamente o que a ${BRAND.name} entende sobre você — e mostra exatamente onde evoluir.`,
    siteName: BRAND.name,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      'Uma leitura contínua da sua evolução profissional. Feita para engenheiros.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport = {
  themeColor: '#090A0F',
  colorScheme: 'dark' as const,
  viewportFit: 'cover' as const,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR" className={`dark ${inter.variable}`}>
      <body className="font-sans bg-background text-foreground">{children}</body>
    </html>
  )
}
