'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Download, PenLine, Settings2 } from 'lucide-react'
import { Pill, StatusPill } from '@/components/trust-ui'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatINR } from '@/lib/legal'
import { downloadContractPdf } from '@/lib/pdf-actions'
import type { Contract, Profile } from '@/lib/types'
import { cn } from '@/lib/utils'

type Tab = 'mine' | 'received' | 'completed'

function ContractRow({ c, profile }: { c: Contract; profile: Profile }) {
  const counterparty = c.partyA.email === profile.email ? c.partyB : c.partyA
  const executed = c.signatures.length >= 2
  return (
    <tr className="border-b border-border transition-colors last:border-0 hover:bg-muted/60">
      <td className="py-3 pl-2 pr-3 align-top">
        <span className="block font-mono text-sm font-semibold text-pki">{c.id}</span>
        <span className="block max-w-56 truncate text-xs text-muted-foreground">{c.title}</span>
      </td>
      <td className="py-3 pr-3 align-top text-sm">{counterparty.name}</td>
      <td className="py-3 pr-3 align-top font-mono text-sm">{formatINR(c.value)}</td>
      <td className="py-3 pr-3 align-top">
        {c.vaultMode ? <Pill tone="pki">Hash-Only Vault</Pill> : <Pill tone="muted">Standard</Pill>}
      </td>
      <td className="py-3 pr-3 align-top"><StatusPill status={c.status} /></td>
      <td className="py-3 pr-2 align-top">
        <div className="flex flex-wrap gap-1.5">
          <Link href={`/contracts/${c.id}/sign`} className={buttonVariants({ size: 'sm', variant: executed ? 'outline' : 'default' })}>
            <PenLine /> Signing Room
          </Link>
          <Button size="sm" variant="outline" disabled={!executed} onClick={() => downloadContractPdf(c)}>
            <Download /> 3-Page PDF
          </Button>
          <Link
            href={`/contracts/${c.id}/manage`}
            className={cn(buttonVariants({ size: 'sm', variant: 'ghost' }), !executed && 'pointer-events-none opacity-50')}
            aria-disabled={!executed}
          >
            <Settings2 /> Manage / No-Dues
          </Link>
        </div>
      </td>
    </tr>
  )
}

export function ContractTable({ mine, profile }: { mine: Contract[]; profile: Profile }) {
  const [tab, setTab] = useState<Tab>('mine')
  const lists: Record<Tab, Contract[]> = {
    mine: mine.filter((c) => c.ownerEmail === profile.email && c.status !== 'closed'),
    received: mine.filter((c) => c.ownerEmail !== profile.email && c.status !== 'closed'),
    completed: mine.filter((c) => c.status === 'closed'),
  }
  const rows = lists[tab]

  return (
    <section className="glass flex flex-col gap-3 rounded-2xl p-4">
      <div role="tablist" aria-label="Contract lists" className="flex w-fit flex-wrap gap-1 rounded-lg border border-border bg-background/40 p-1">
        {([['mine', 'Created by Me'], ['received', 'Sent to Me'], ['completed', 'Completed']] as const).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm transition-colors',
              tab === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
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
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-2 pl-2 pr-3 font-medium">Contract</th>
                <th className="py-2 pr-3 font-medium">Counterparty</th>
                <th className="py-2 pr-3 font-medium">Value</th>
                <th className="py-2 pr-3 font-medium">Privacy</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => <ContractRow key={c.id} c={c} profile={profile} />)}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
