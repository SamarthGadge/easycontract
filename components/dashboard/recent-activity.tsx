'use client'

import Link from 'next/link'
import { Activity } from 'lucide-react'
import type { ActivityItem } from '@/lib/dashboard'

function relative(ts: string) {
  const diff = Date.now() - new Date(ts).getTime()
  const mins = Math.round(diff / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.round(hrs / 24)
  if (days < 30) return `${days}d ago`
  return new Date(ts).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

export function RecentActivity({ items }: { items: ActivityItem[] }) {
  return (
    <section aria-labelledby="recent-activity" className="glass flex flex-col gap-4 rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <h2 id="recent-activity" className="flex items-center gap-2 font-medium">
          <Activity className="size-4 text-primary" aria-hidden /> Recent activity
        </h2>
        <span className="font-mono text-[11px] text-muted-foreground">from audit ledger</span>
      </div>
      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No activity yet.</p>
      ) : (
        <ol className="flex flex-col">
          {items.map((e, i) => (
            <li key={`${e.contractId}-${e.id}`} className="relative flex gap-3 pb-4 last:pb-0">
              {i < items.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-border" aria-hidden />}
              <span className="relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-primary bg-background" aria-hidden />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm">{e.label}</span>
                  <time dateTime={e.timestamp} className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {relative(e.timestamp)}
                  </time>
                </div>
                <span className="truncate text-xs text-muted-foreground">
                  <Link href={`/contracts/${e.contractId}/sign`} className="font-mono text-pki hover:underline">
                    {e.contractId}
                  </Link>{' '}
                  · {e.actor}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
