import {
  LayoutDashboard,
  MessagesSquare,
  History,
  Settings,
  Globe,
  FileText,
  FileSearch,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  slug: string
  label: string
  href: string
  icon: LucideIcon
  /** Quando presente, a área é sinalizada como "Em construção" (renderizada mutada). */
  badge?: string
}

export interface NavGroup {
  id: string
  /** Cabeçalho do grupo (eyebrow). Ausente = grupo utilitário sem título. */
  label?: string
  items: NavItem[]
}

/**
 * Navegação organizada pela jornada de compreensão do profissional (não por
 * funcionalidade). Tudo alimenta um único modelo vivo. URLs preservadas.
 */
export const navGroups: NavGroup[] = [
  {
    id: 'compreensao',
    items: [
      { slug: 'dashboard', label: 'Panorama', href: '/dashboard', icon: LayoutDashboard },
      { slug: 'interview', label: 'Entrevistas', href: '/interview', icon: MessagesSquare },
      { slug: 'history', label: 'Linha do tempo', href: '/history', icon: History },
      { slug: 'resume-intelligence', label: 'Otimizar currículo', href: '/resume-intelligence', icon: FileSearch },
      { slug: 'settings', label: 'Configurações', href: '/settings', icon: Settings },
    ],
  }
]

/** Lista achatada — mantida para consumidores existentes (findNavItem, títulos de página). */
export const navItems: NavItem[] = navGroups.flatMap((group) => group.items)

export function findNavItem(pathname: string): NavItem | undefined {
  return navItems.find((item) => pathname === item.href || pathname.startsWith(item.href + '/'))
}
