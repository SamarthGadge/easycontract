'use client'

import Link from 'next/link'
import { Lock, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { store, useAppState } from '@/lib/store'
import { Button, buttonVariants } from '@/components/ui/button'
import { LoadingBlock, PageShell } from './trust-ui'
import type { Profile } from '@/lib/types'

export function AuthGate({ children }: { children: (profile: Profile) => React.ReactNode }) {
  const { ready, profile } = useAppState()
  if (!ready) return <PageShell><LoadingBlock /></PageShell>
  if (!profile) {
    return (
      <PageShell>
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border bg-card p-8 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-pki-soft text-pki">
            <Lock className="size-5" aria-hidden />
          </span>
          <h1 className="text-xl font-semibold">Sign in to continue</h1>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            Contracts are bound to a verified identity. Sign in, or use the one-tap demo account to explore every feature instantly.
          </p>
          <div className="flex w-full flex-col gap-2 sm:flex-row">
            <Button
              size="lg"
              className="h-10 flex-1"
              onClick={() => {
                store.demoLogin()
                toast.success('Signed in as Aarav Mehta (demo)')
              }}
            >
              <Zap /> Demo Quick-Login
            </Button>
            <Link href="/auth" className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-10 flex-1' })}>
              Sign in / Sign up
            </Link>
          </div>
        </div>
      </PageShell>
    )
  }
  return <>{children(profile)}</>
}
