'use client'

import Link from 'next/link'
import { CalendarClock } from 'lucide-react'
import type { DeadlineItem } from '@/lib/dashboard'
import { formatINR } from '@/lib/legal'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

function DueTag({ days }: { days: number }) {
  const label = days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Today' : `in ${days}d`
  const tone = days < 0 ? 'bg-danger-soft text-danger' : days <= 7 ? 'bg-warning-soft text-warning' : 'bg-muted text-muted-foreground'
  return <span className={cn('shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px]', tone)}>{label}</span>
}

export function UpcomingDeadlines({ items }: { items: DeadlineItem[] }) {
  return (
    <section aria-labelledby="deadlines" className="glass flex flex-col gap-4 rounded-2xl p-5">
      <h2 id="deadlines" className="flex items-center gap-2 font-medium">
        <CalendarClock className="size-4 text-pki" aria-hidden /> Upcoming deadlines
      </h2>
      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Nothing due. All milestones are settled.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((d) => (
            <li key={d.key}>
              <Link
                href={`/contracts/${d.contractId}/manage`}
                className="flex items-center gap-3 rounded-xl border border-transparent p-2 outline-none transition-colors hover:border-border hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex w-11 shrink-0 flex-col items-center rounded-lg border border-border bg-background/50 py-1">
                  <span className="font-mono text-[10px] uppercase text-muted-foreground">
                    {new Date(d.dueDate).toLocaleDateString('en-IN', { month: 'short' })}
                  </span>
                  <span className="font-mono text-base font-semibold leading-tight">{new Date(d.dueDate).getDate()}</span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm">{d.label}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {d.contractId} · {d.amount ? formatINR(d.amount) : formatDate(d.dueDate)}
                  </span>
                </div>
                <DueTag days={d.daysLeft} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
