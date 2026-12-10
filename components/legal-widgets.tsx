'use client'

import { BadgeCheck, Gavel, Languages, ShieldAlert } from 'lucide-react'
import type { Language } from '@/lib/types'
import type { StatutoryHit } from '@/lib/legal'
import { plainSummary } from '@/lib/legal'
import { cn } from '@/lib/utils'

export function StatutoryAlert({ hits }: { hits: StatutoryHit[] }) {
  if (!hits.length) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-verified/25 bg-verified-soft p-3 text-sm">
        <BadgeCheck className="mt-0.5 size-4 shrink-0 text-verified" aria-hidden />
        <p className="leading-relaxed text-foreground">
          <span className="font-medium text-verified">IT Act First Schedule check passed.</span> No legally excluded instrument detected — this agreement can be executed electronically under Section 10A.
        </p>
      </div>
    )
  }
  return (
    <div role="alert" className="flex flex-col gap-2 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold text-danger">
        <ShieldAlert className="size-4" aria-hidden /> Statutory block: wet-ink registration required
      </p>
      <p className="leading-relaxed text-foreground">
        Section 1(4) of the Information Technology Act, 2000 excludes the following instruments from electronic execution. Digital signing is disabled for this draft.
      </p>
      <ul className="flex flex-col gap-1.5">
        {hits.map((h) => (
          <li key={h.instrument} className="rounded-md border border-danger/20 bg-card p-2">
            <span className="font-medium">{h.instrument}</span>
            <span className="block text-xs text-muted-foreground">{h.reference}</span>
            <span className="mt-1 block text-xs">
              Matched phrase: <code className="rounded bg-danger-soft px-1 font-mono text-danger">{h.matched}</code>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const LANGS: { id: Language; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'mr', label: 'मराठी' },
]

export function PlainLanguagePanel({
  lang,
  onLangChange,
  data,
}: {
  lang: Language
  onLangChange: (l: Language) => void
  data: Parameters<typeof plainSummary>[1]
}) {
  const points = plainSummary(lang, data)
  return (
    <section aria-labelledby="plain-title" className="flex flex-col gap-3 rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="plain-title" className="flex items-center gap-2 font-semibold">
          <Languages className="size-4 text-pki" aria-hidden /> Plain-Language Summary
        </h2>
        <div role="radiogroup" aria-label="Summary language" className="flex rounded-md border p-0.5">
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={lang === l.id}
              onClick={() => onLangChange(l.id)}
              className={cn('rounded px-2.5 py-1 text-xs', lang === l.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted')}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <ul className="flex flex-col gap-2" lang={lang}>
        {points.map((p) => (
          <li key={p} className="flex gap-2 text-sm leading-relaxed">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-pki" aria-hidden />
            {p}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function FairnessGauge({ score }: { score: number }) {
  const tone = score >= 85 ? 'text-verified' : score >= 60 ? 'text-warning' : 'text-danger'
  return (
    <div className="flex items-center gap-3">
      <div className="relative size-14">
        <svg viewBox="0 0 36 36" className="size-14 -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--border)" strokeWidth="3" />
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${(score / 100) * 97.4} 97.4`} className={tone} />
        </svg>
        <span className={cn('absolute inset-0 flex items-center justify-center font-mono text-sm font-semibold', tone)}>{score}</span>
      </div>
      <div className="flex flex-col">
        <span className="flex items-center gap-1 text-sm font-medium"><Gavel className="size-3.5" aria-hidden /> AI Fairness Score</span>
        <span className="text-xs text-muted-foreground">{score >= 85 ? 'Balanced for both parties' : score >= 60 ? 'Some risks — review findings' : 'High risk — fix before signing'}</span>
      </div>
    </div>
  )
}
