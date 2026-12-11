'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Plus } from 'lucide-react'
import { NAV_ITEMS } from './nav-items'

export function AppTopbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname()
  const current = NAV_ITEMS.find((n) => n.match(pathname))

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/60 backdrop-blur-xl">
      <div className="flex h-14 items-center justify-between gap-3 px-4 md:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">EasyContract</span>
            <span className="text-muted-foreground/50" aria-hidden>/</span>
            <span className="font-medium">{current?.label ?? 'Workspace'}</span>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 font-mono text-[11px] text-muted-foreground sm:flex">
            <span className="animate-pulse-dot size-1.5 rounded-full bg-primary" aria-hidden />
            Ledger synced
          </span>
          <Link
            href="/contracts/new"
            className="bg-brand-gradient inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-primary-foreground shadow-[0_0_24px_-6px] shadow-primary/60 transition-opacity hover:opacity-90"
          >
            <Plus className="size-4" aria-hidden />
            <span className="hidden sm:inline">New contract</span>
            <span className="sr-only sm:hidden">New contract</span>
          </Link>
        </div>
      </div>
    </header>
  )
}
