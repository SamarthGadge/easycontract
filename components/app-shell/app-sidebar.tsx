'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { LogOut, ShieldCheck, X } from 'lucide-react'
import { toast } from 'sonner'
import { store, useAppState } from '@/lib/store'
import { cn } from '@/lib/utils'
import { Logo } from '@/components/site-header'
import { NAV_ITEMS } from './nav-items'

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { profile } = useAppState()

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="flex items-center justify-between px-2 pt-1">
        <Logo />
      </div>

      <nav aria-label="Workspace" className="flex flex-1 flex-col gap-1">
        <span className="px-3 pb-1 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Workspace</span>
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
                active && 'text-foreground',
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-lg border border-primary/25 bg-sidebar-accent"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  aria-hidden
                />
              )}
              <Icon className={cn('relative size-4 transition-colors', active ? 'text-primary' : 'group-hover:text-foreground')} aria-hidden />
              <span className="relative">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {profile ? (
        <div className="glass flex items-center gap-3 rounded-xl p-3">
          <span className="bg-brand-gradient flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-primary-foreground">
            {profile.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-1 truncate text-sm font-medium">
              <span className="truncate">{profile.name}</span>
              {profile.emailVerified && profile.phoneVerified && (
                <ShieldCheck className="size-3.5 shrink-0 text-verified" aria-label="Verified identity" />
              )}
            </span>
            <span className="truncate text-xs text-muted-foreground">{profile.email}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              store.signOut()
              toast.success('Signed out')
            }}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      ) : (
        <Link
          href="/auth"
          onClick={onNavigate}
          className="bg-brand-gradient rounded-lg px-3 py-2 text-center text-sm font-medium text-primary-foreground"
        >
          Sign in
        </Link>
      )}
    </div>
  )
}

export function AppSidebar({ mobileOpen, onClose }: { mobileOpen: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileOpen, onClose])

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-sidebar-border bg-sidebar backdrop-blur-xl lg:block">
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <motion.button
              type="button"
              aria-label="Close navigation"
              className="absolute inset-0 bg-background/70 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.aside
              className="absolute inset-y-0 left-0 w-72 border-r border-sidebar-border bg-popover"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            >
              <button
                type="button"
                onClick={onClose}
                className="absolute right-3 top-4 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close navigation"
              >
                <X className="size-4" />
              </button>
              <SidebarContent onNavigate={onClose} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
