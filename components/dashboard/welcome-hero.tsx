'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowUpRight, ShieldCheck } from 'lucide-react'
import type { Profile } from '@/lib/types'

function greeting(now: Date) {
  const h = Number(now.toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }))
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export function WelcomeHero({ profile, trustScore, pending }: { profile: Profile; trustScore: number; pending: number }) {
  const first = profile.name.split(' ')[0]
  const circumference = 2 * Math.PI * 34

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="glass relative flex flex-col gap-6 overflow-hidden rounded-3xl p-6 md:flex-row md:items-center md:justify-between md:p-8"
    >
      <div className="bg-brand-gradient pointer-events-none absolute inset-x-0 top-0 h-px opacity-70" aria-hidden />
      <div className="flex flex-col gap-3">
        <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{greeting(new Date())}</span>
        <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
          Welcome back, <span className="text-gradient">{first}</span>
        </h1>
        <p className="max-w-lg text-pretty leading-relaxed text-muted-foreground">
          {pending > 0
            ? `${pending} contract${pending === 1 ? ' is' : 's are'} waiting on a signature. Every action below is sealed into a hash-chained audit trail.`
            : 'Every contract is sealed. Draft a new one from a WhatsApp chat in under a minute.'}
        </p>
      </div>

      <Link
        href="/profile"
        className="group flex items-center gap-4 rounded-2xl border border-border bg-background/40 p-4 outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="relative size-20">
          <svg viewBox="0 0 80 80" className="size-20 -rotate-90" aria-hidden>
            <defs>
              <linearGradient id="trust-ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="var(--primary)" />
                <stop offset="100%" stopColor="var(--violet)" />
              </linearGradient>
            </defs>
            <circle cx="40" cy="40" r="34" fill="none" stroke="var(--border)" strokeWidth="6" />
            <motion.circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="url(#trust-ring)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: circumference * (1 - trustScore / 100) }}
              transition={{ delay: 0.3, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-mono text-lg font-semibold">{trustScore}</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-1.5 text-sm font-medium">
            <ShieldCheck className="size-4 text-verified" aria-hidden /> Trust score
          </span>
          <span className="text-xs text-muted-foreground">Out of 100 · view profile</span>
          <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </div>
      </Link>
    </motion.section>
  )
}
