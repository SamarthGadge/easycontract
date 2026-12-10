'use client'

import { ShieldCheck } from 'lucide-react'
import type { Contract, Profile } from '@/lib/types'
import { computeTrust } from '@/lib/format'

export function TrustBadge({ profile, contracts }: { profile: Profile; contracts: Contract[] }) {
  const t = computeTrust(profile, contracts)
  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-primary p-5 text-primary-foreground">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-wider text-primary-foreground/60">Public Trust Score</span>
          <span className="text-lg font-semibold">{profile.name}</span>
        </div>
        <div className="flex size-16 flex-col items-center justify-center rounded-full border-2 border-verified">
          <span className="font-mono text-xl font-semibold leading-none">{t.score}</span>
          <span className="text-[10px] text-primary-foreground/60">/100</span>
        </div>
      </div>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-primary-foreground/85">
        <span>{t.onTimePct}% On-Time Fulfillment</span>
        <span aria-hidden>•</span>
        <span>{t.completed} Completed</span>
        <span aria-hidden>•</span>
        <span>{t.disputes} Disputes</span>
        {t.verified && (
          <>
            <span aria-hidden>•</span>
            <span className="flex items-center gap-1 text-verified"><ShieldCheck className="size-3.5" aria-hidden /> Verified Identity</span>
          </>
        )}
      </p>
    </div>
  )
}
