'use client'

import Link from 'next/link'
import { AlertTriangle, MessageSquareText, Radar, ShieldCheck } from 'lucide-react'
import { useAppState } from '@/lib/store'
import { AuthGate } from '@/components/auth-gate'
import { PageShell, StatusPill } from '@/components/trust-ui'
import { PageHeading } from '@/components/app-shell/page-heading'
import { buttonVariants } from '@/components/ui/button'
import { myContracts } from '@/lib/dashboard'
import { formatDate } from '@/lib/format'
import type { Profile } from '@/lib/types'
import { cn } from '@/lib/utils'

function scoreTone(score: number) {
  if (score >= 80) return 'text-verified border-verified/30 bg-verified-soft'
  if (score >= 60) return 'text-warning border-warning/30 bg-warning-soft'
  return 'text-danger border-danger/30 bg-danger-soft'
}

function RiskOverview({ profile }: { profile: Profile }) {
  const { contracts } = useAppState()
  const mine = myContracts(contracts, profile)
  const scanned = mine.filter((c) => c.fairness)
  const unscanned = mine.length - scanned.length

  return (
    <PageShell className="flex flex-col gap-6">
      <PageHeading
        title="AI Risk Detection"
        description="Fairness audits and statutory checks run inside the contract builder before sealing. Results are stored on each contract and recorded in its audit trail."
        action={
          <Link href="/contracts/new" className={buttonVariants({ size: 'lg', className: 'h-10' })}>
            <MessageSquareText /> Scan a WhatsApp chat
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="glass flex items-center gap-3 rounded-2xl p-4">
          <Radar className="size-5 text-primary" aria-hidden />
          <div className="flex flex-col">
            <span className="font-mono text-2xl font-semibold">{scanned.length}</span>
            <span className="text-xs text-muted-foreground">Contracts audited</span>
          </div>
        </div>
        <div className="glass flex items-center gap-3 rounded-2xl p-4">
          <AlertTriangle className="size-5 text-warning" aria-hidden />
          <div className="flex flex-col">
            <span className="font-mono text-2xl font-semibold">{scanned.reduce((n, c) => n + (c.fairness?.findings.length ?? 0), 0)}</span>
            <span className="text-xs text-muted-foreground">Findings flagged</span>
          </div>
        </div>
        <div className="glass flex items-center gap-3 rounded-2xl p-4">
          <ShieldCheck className="size-5 text-muted-foreground" aria-hidden />
          <div className="flex flex-col">
            <span className="font-mono text-2xl font-semibold">{unscanned}</span>
            <span className="text-xs text-muted-foreground">Without an audit record</span>
          </div>
        </div>
      </div>

      {scanned.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
          No audits yet. Create a contract to run the fairness and statutory scan.
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {scanned.map((c) => (
            <li key={c.id} className="glass flex flex-col gap-4 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col">
                  <span className="font-mono text-sm font-semibold text-pki">{c.id}</span>
                  <span className="truncate text-sm">{c.title}</span>
                  <span className="text-xs text-muted-foreground">Scanned {formatDate(c.fairness!.scannedAt)}</span>
                </div>
                <span className={cn('flex size-14 shrink-0 flex-col items-center justify-center rounded-xl border font-mono', scoreTone(c.fairness!.score))}>
                  <span className="text-lg font-semibold leading-none">{c.fairness!.score}</span>
                  <span className="text-[9px] uppercase tracking-wider opacity-80">fair</span>
                </span>
              </div>
              {c.fairness!.findings.length > 0 ? (
                <ul className="flex flex-col gap-1.5">
                  {c.fairness!.findings.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="flex items-center gap-2 text-sm text-verified">
                  <ShieldCheck className="size-4" aria-hidden /> No one-sided clauses detected
                </p>
              )}
              <div className="flex items-center justify-between border-t border-border pt-3">
                <StatusPill status={c.status} />
                <Link href={`/contracts/${c.id}/sign`} className="text-sm text-primary hover:underline">
                  Open contract
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  )
}

export default function RiskPage() {
  return <AuthGate>{(profile) => <RiskOverview profile={profile} />}</AuthGate>
}
