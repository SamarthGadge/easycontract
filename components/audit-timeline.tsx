'use client'

import useSWR from 'swr'
import { Link2, ShieldAlert, ShieldCheck } from 'lucide-react'
import type { AuditEvent } from '@/lib/types'
import { verifyAuditChain } from '@/lib/crypto'
import { formatIST } from '@/lib/format'
import { HashText, Pill } from './trust-ui'

export function useChainStatus(audit: AuditEvent[]) {
  const key = audit.length ? ['chain', audit[audit.length - 1].hash, audit.length] : null
  return useSWR(key, () => verifyAuditChain(audit), { revalidateOnFocus: false })
}

export function AuditTimeline({ audit }: { audit: AuditEvent[] }) {
  const { data: chain } = useChainStatus(audit)
  return (
    <section aria-labelledby="audit-title" className="flex flex-col gap-4 rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="audit-title" className="flex items-center gap-2 font-semibold">
          <Link2 className="size-4 text-pki" aria-hidden /> Hash-Chained Audit Timeline
        </h2>
        {chain ? (
          chain.valid ? (
            <Pill tone="verified"><ShieldCheck className="size-3" /> Chain intact · {audit.length} events</Pill>
          ) : (
            <Pill tone="danger"><ShieldAlert className="size-3" /> Chain broken at event {(chain.brokenAt ?? 0) + 1}</Pill>
          )
        ) : (
          <Pill tone="muted">Verifying…</Pill>
        )}
      </div>
      <p className="font-mono text-xs text-muted-foreground">Event Hash = SHA256(Previous Hash + Event Data + Timestamp)</p>
      <ol className="flex flex-col">
        {audit.map((e, i) => (
          <li key={e.id} className="relative flex gap-3 pb-4 last:pb-0">
            {i < audit.length - 1 && <span className="absolute top-6 left-[11px] h-full w-px bg-border" aria-hidden />}
            <span className="relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border bg-pki-soft font-mono text-[10px] font-semibold text-pki">
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-sm font-medium">{e.label}</span>
                <time className="font-mono text-xs text-muted-foreground" dateTime={e.timestamp}>{formatIST(e.timestamp)}</time>
              </div>
              <span className="text-xs text-muted-foreground">by {e.actor}</span>
              <div className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="text-muted-foreground">prev</span>
                <HashText value={e.prevHash} label="Previous hash" />
                <span className="text-muted-foreground">hash</span>
                <HashText value={e.hash} label="Event hash" />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
