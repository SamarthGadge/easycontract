'use client'

import Link from 'next/link'
import { ArrowRight, Fingerprint, ShieldCheck } from 'lucide-react'
import { useContract } from '@/lib/store'
import { formatINR } from '@/lib/legal'
import { HashText, Pill, StatusPill } from '@/components/trust-ui'

export function DemoContractCard() {
  const { ready, contract } = useContract('EC-2026-8492')
  return (
    <div className="relative">
      <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-xl border bg-muted" aria-hidden />
      <article className="relative flex flex-col gap-5 rounded-xl border bg-card p-6">
        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-sm font-semibold text-pki">EC-2026-8492</span>
            <h2 className="text-pretty font-semibold leading-snug">Freelance Web Development & Milestone Agreement</h2>
          </div>
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-verified text-verified">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
        </header>
        {!ready || !contract ? (
          <div className="h-40 animate-pulse rounded-md bg-muted" />
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-muted-foreground">Party A</dt><dd className="font-medium">{contract.partyA.name}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Party B</dt><dd className="font-medium">{contract.partyB.name}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Deal value</dt><dd className="font-mono">{formatINR(contract.value)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Status</dt><dd><StatusPill status={contract.status} /></dd></div>
            </dl>
            <div className="flex flex-col gap-2 border-t pt-4">
              {contract.signatures.map((s) => (
                <div key={s.party} className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5"><Fingerprint className="size-3.5 text-pki" aria-hidden /> {s.signerName}</span>
                  <Pill tone="pki">ECDSA P-256</Pill>
                </div>
              ))}
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">SHA-256</span>
                <HashText value={contract.contentHash} label="Contract hash" />
              </div>
            </div>
          </>
        )}
        <Link href="/verify?id=EC-2026-8492" className="flex items-center justify-between rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Try live verification on this demo
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </article>
    </div>
  )
}
