'use client'

import { motion } from 'framer-motion'
import { FilePen, FileStack, FileCheck2, Hourglass, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Stat {
  label: string
  value: number
  hint: string
  icon: LucideIcon
  tone: string
}

export function StatCards({ total, signed, pending, drafts }: { total: number; signed: number; pending: number; drafts: number }) {
  const stats: Stat[] = [
    { label: 'Total contracts', value: total, hint: 'Across every party role', icon: FileStack, tone: 'text-primary bg-primary/12' },
    { label: 'Signed', value: signed, hint: 'Sealed by all signatories', icon: FileCheck2, tone: 'text-verified bg-verified-soft' },
    { label: 'Pending', value: pending, hint: 'Awaiting a signature', icon: Hourglass, tone: 'text-warning bg-warning-soft' },
    { label: 'Drafts', value: drafts, hint: 'Draft saving not yet enabled', icon: FilePen, tone: 'text-pki bg-pki-soft' },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stats.map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 + i * 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="glass group relative flex flex-col gap-4 overflow-hidden rounded-2xl p-4 transition-colors hover:border-primary/30"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{s.label}</span>
            <span className={cn('flex size-8 items-center justify-center rounded-lg', s.tone)}>
              <s.icon className="size-4" aria-hidden />
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-mono text-3xl font-semibold tracking-tight">{s.value}</span>
            <span className="text-xs text-muted-foreground">{s.hint}</span>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
