'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { FileSignature, Menu, ShieldCheck, X } from 'lucide-react'
import { useAppState } from '@/lib/store'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'

const NAV = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/contracts/new', label: 'New Contract' },
  { href: '/verify', label: 'Verify' },
]

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-foreground">
      <span className="bg-brand-gradient flex size-8 items-center justify-center rounded-lg text-primary-foreground shadow-[0_0_20px_-4px] shadow-primary/70">
        <FileSignature className="size-4" aria-hidden />
      </span>
      <span>
        EasyContract
        <span className="ml-1.5 rounded border border-primary/30 bg-primary/10 px-1 py-px align-middle font-mono text-[10px] font-medium text-primary">2.0</span>
      </span>
    </Link>
  )
}

export function SiteHeader() {
  const pathname = usePathname()
  const { profile } = useAppState()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={pathname.startsWith(n.href) ? 'page' : undefined}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                pathname.startsWith(n.href) && 'bg-muted font-medium text-foreground',
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {profile ? (
            <Link href="/profile" className="flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-muted">
              <span className="flex size-7 items-center justify-center rounded-full bg-pki-soft text-xs font-semibold text-pki">
                {profile.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
              </span>
              <span className="max-w-32 truncate">{profile.name}</span>
              {profile.emailVerified && profile.phoneVerified && <ShieldCheck className="size-4 text-verified" aria-label="Verified identity" />}
            </Link>
          ) : (
            <Link href="/auth" className={buttonVariants({ size: 'lg' })}>
              Sign in
            </Link>
          )}
        </div>
        <button
          type="button"
          className="rounded-md p-2 md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {open && (
        <nav aria-label="Mobile" className="flex flex-col gap-1 border-t px-4 py-3 md:hidden">
          {[...NAV, profile ? { href: '/profile', label: 'Trust Profile' } : { href: '/auth', label: 'Sign in' }].map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-sm hover:bg-muted">
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}
