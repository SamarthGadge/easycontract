'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ClipboardCheck, Download, FilePlus2, FileSignature, PenLine, Settings2, ShieldCheck } from 'lucide-react'
import { useAppState } from '@/lib/store'
import { AuthGate } from '@/components/auth-gate'
import { PageShell, Pill, StatusPill } from '@/components/trust-ui'
import { Button, buttonVariants } from '@/components/ui/button'
import { computeTrust } from '@/lib/format'
import { formatINR } from '@/lib/legal'
import { downloadContractPdf } from '@/lib/pdf-actions'
import type { Contract, Profile } from '@/lib/types'
import { cn } from '@/lib/utils'

type Tab = 'mine' | 'received' | 'completed'

function StatCard({ icon: Icon, label, value, tone }: { icon: typeof ShieldCheck; label: string; value: string | number; tone: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <span className={cn('flex size-8 items-center justify-center rounded-md', tone)}><Icon className="size-4" aria-hidden /></span>
      <div className="flex flex-col">
        <span className="font-mono text-2xl font-semibold">{value}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
    </div>
  )
}

function ContractRow({ c, profile }: { c: Contract; profile: Profile }) {
  const counterparty = c.partyA.email === profile.email ? c.partyB : c.partyA
  const executed = c.signatures.length >= 2
  return (
    <tr className="border-b last:border-0">
      <td className="py-3 pr-3 align-top">
        <span className="block font-mono text-sm font-semibold text-pki">{c.id}</span>
        <span className="block max-w-56 truncate text-xs text-muted-foreground">{c.title}</span>
      </td>
      <td className="py-3 pr-3 align-top text-sm">{counterparty.name}</td>
      <td className="py-3 pr-3 align-top font-mono text-sm">{formatINR(c.value)}</td>
      <td className="py-3 pr-3 align-top">
        {c.vaultMode ? <Pill tone="pki">Hash-Only Vault</Pill> : <Pill tone="muted">Standard</Pill>}
      </td>
      <td className="py-3 pr-3 align-top"><StatusPill status={c.status} /></td>
      <td className="py-3 align-top">
        <div className="flex flex-wrap gap-1.5">
          <Link href={`/contracts/${c.id}/sign`} className={buttonVariants({ size: 'sm', variant: executed ? 'outline' : 'default' })}>
            <PenLine /> Signing Room
          </Link>
          <Button size="sm" variant="outline" disabled={!executed} onClick={() => downloadContractPdf(c)}>
            <Download /> 3-Page PDF
          </Button>
          <Link href={`/contracts/${c.id}/manage`} className={cn(buttonVariants({ size: 'sm', variant: 'ghost' }), !executed && 'pointer-events-none opacity-50')} aria-disabled={!executed}>
            <Settings2 /> Manage / No-Dues
          </Link>
        </div>
      </td>
    </tr>
  )
}

function Dashboard({ profile }: { profile: Profile }) {
  const { contracts } = useAppState()
  const [tab, setTab] = useState<Tab>('mine')
  const mine = contracts.filter((c) => c.partyA.email === profile.email || c.partyB.email === profile.email || c.ownerEmail === profile.email)
  const trust = computeTrust(profile, contracts)
  const lists: Record<Tab, Contract[]> = {
    mine: mine.filter((c) => c.ownerEmail === profile.email && c.status !== 'closed'),
    received: mine.filter((c) => c.ownerEmail !== profile.email && c.status !== 'closed'),
    completed: mine.filter((c) => c.status === 'closed'),
  }
  const rows = lists[tab]

  return (
    <PageShell className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Welcome back, {profile.name.split(' ')[0]}.</p>
        </div>
        <Link href="/contracts/new" className={buttonVariants({ size: 'lg', className: 'h-10' })}><FilePlus2 /> New Contract</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={FileSignature} label="Active Contracts" value={mine.filter((c) => ['executed', 'disputed'].includes(c.status)).length} tone="bg-pki-soft text-pki" />
        <StatCard icon={PenLine} label="Pending Signatures" value={mine.filter((c) => ['awaiting_signatures', 'partially_signed'].includes(c.status)).length} tone="bg-warning-soft text-warning" />
        <StatCard icon={ClipboardCheck} label="Completed / No-Dues" value={lists.completed.length} tone="bg-verified-soft text-verified" />
        <Link href="/profile" className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <StatCard icon={ShieldCheck} label="Your Trust Score" value={`${trust.score}/100`} tone="bg-primary text-primary-foreground" />
        </Link>
      </div>

      <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <div role="tablist" aria-label="Contract lists" className="flex flex-wrap gap-1">
          {([['mine', 'Created by Me'], ['received', 'Sent to Me'], ['completed', 'Completed']] as const).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn('rounded-md px-3 py-1.5 text-sm', tab === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted')}
            >
              {label} <span className="ml-1 font-mono text-xs opacity-70">{lists[id].length}</span>
            </button>
          ))}
        </div>
        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No contracts here yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Contract</th>
                  <th className="py-2 pr-3 font-medium">Counterparty</th>
                  <th className="py-2 pr-3 font-medium">Value</th>
                  <th className="py-2 pr-3 font-medium">Privacy</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => <ContractRow key={c.id} c={c} profile={profile} />)}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PageShell>
  )
}

export default function DashboardPage() {
  return <AuthGate>{(profile) => <Dashboard profile={profile} />}</AuthGate>
}
