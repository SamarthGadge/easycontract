import {
  Bot,
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  Radar,
  ScanSearch,
  Settings,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  match: (pathname: string) => boolean
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, match: (p) => p === '/dashboard' },
  { href: '/contracts/new', label: 'Create Contract', icon: FilePlus2, match: (p) => p === '/contracts/new' },
  { href: '/risk', label: 'AI Risk Detection', icon: Radar, match: (p) => p.startsWith('/risk') },
  {
    href: '/contracts',
    label: 'My Contracts',
    icon: FolderKanban,
    match: (p) => p === '/contracts' || (/^\/contracts\/[^/]+\/manage/.test(p)),
  },
  {
    href: '/signing',
    label: 'Multi-Party Signing',
    icon: UsersRound,
    match: (p) => p.startsWith('/signing') || /^\/contracts\/[^/]+\/sign/.test(p),
  },
  { href: '/verify', label: 'Verify Documents', icon: ScanSearch, match: (p) => p.startsWith('/verify') },
  { href: '/assistant', label: 'AI Assistant', icon: Bot, match: (p) => p.startsWith('/assistant') },
  { href: '/profile', label: 'Settings', icon: Settings, match: (p) => p.startsWith('/profile') },
]

const APP_PREFIXES = ['/dashboard', '/contracts', '/risk', '/signing', '/verify', '/assistant', '/profile']

export function isAppRoute(pathname: string) {
  return APP_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
