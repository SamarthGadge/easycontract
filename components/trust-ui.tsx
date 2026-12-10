'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { STATUS_META } from '@/lib/format'
import type { ContractStatus } from '@/lib/types'

export type Tone = 'verified' | 'warning' | 'pki' | 'danger' | 'muted'

const TONE_CLASSES: Record<Tone, string> = {
  verified: 'bg-verified-soft text-verified border-verified/25',
  warning: 'bg-warning-soft text-warning border-warning/25',
  pki: 'bg-pki-soft text-pki border-pki/25',
  danger: 'bg-danger-soft text-danger border-danger/25',
  muted: 'bg-muted text-muted-foreground border-border',
}

export function Pill({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium', TONE_CLASSES[tone], className)}>
      {children}
    </span>
  )
}

export function StatusPill({ status }: { status: ContractStatus }) {
  const meta = STATUS_META[status]
  return <Pill tone={meta.tone}>{meta.label}</Pill>
}

export function HashText({ value, label, truncate = true, className }: { value: string; label?: string; truncate?: boolean; className?: string }) {
  const [copied, setCopied] = useState(false)
  const display = truncate && value.length > 28 ? `${value.slice(0, 14)}…${value.slice(-10)}` : value
  return (
    <span className={cn('inline-flex min-w-0 max-w-full items-center gap-1.5', className)}>
      <code className={cn('min-w-0 font-mono text-xs text-foreground/80', truncate ? 'truncate' : 'break-all')} title={value}>
        {display}
      </code>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            setCopied(true)
            toast.success(`${label ?? 'Value'} copied`)
            setTimeout(() => setCopied(false), 1500)
          } catch {
            toast.error('Clipboard unavailable')
          }
        }}
        className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label={`Copy ${label ?? 'value'}`}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
    </span>
  )
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm">{children}</dd>
    </div>
  )
}

export function PageShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return <main className={cn('mx-auto w-full max-w-6xl px-4 py-8 md:py-10', className)}>{children}</main>
}

export function LoadingBlock({ label = 'Loading secure ledger…' }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-64 items-center justify-center gap-3 text-sm text-muted-foreground">
      <span className="size-4 animate-spin rounded-full border-2 border-pki border-t-transparent" aria-hidden />
      {label}
    </div>
  )
}
