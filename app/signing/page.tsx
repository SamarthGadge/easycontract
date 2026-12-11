'use client'

import Link from 'next/link'
import { CheckCircle2, Circle, Fingerprint, PenLine } from 'lucide-react'
import { useAppState } from '@/lib/store'
import { AuthGate } from '@/components/auth-gate'
import { PageShell, StatusPill } from '@/components/trust-ui'
import { PageHeading } from '@/components/app-shell/page-heading'
import { buttonVariants } from '@/components/ui/button'
import { myContracts } from '@/lib/dashboard'
import { formatINR } from '@/lib/legal'
import { formatIST } from '@/lib/format'
import type { Contract, Profile } from '@/lib/types'

function SignerRow({ contract, role }: { contract: Contract; role: 'A' | 'B' }) {
  const party = role === 'A' ? contract.partyA : contract.partyB
  const sig = contract.signatures.find((s) => s.party === role)
  return (
    <li className="flex items-center gap-3">
      {sig ? <CheckCircle2 className="size-4 shrink-0 text-verified" aria-hidden /> : <Circle className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm">{party.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {sig ? `Signed ${formatIST(sig.signedAt)}` : 'Awaiting signature'}
        </span>
      </div>
      <span className="font-mono text-[11px] text-muted-foreground">Party {role}</span>
    </li>
  )
}

function SigningQueue({ profile }: { profile: Profile }) {
  const { contracts } = useAppState()
  const queue = myContracts(contracts, profile).filter((c) => ['awaiting_signatures', 'partially_signed'].includes(c.status))

  return (
    <PageShell className="flex flex-col gap-6">
      <PageHeading
        title="Multi-Party Signing"
        description="Contracts still collecting signatures. Each signature binds a WebAuthn biometric, an ECDSA P-256 key, liveness video and forensic telemetry. Contracts currently support two parties."
      />

      {queue.length === 0 ? (
        <div className="glass flex flex-col items-center gap-2 rounded-2xl p-10 text-center">
          <Fingerprint className="size-6 text-verified" aria-hidden />
          <p className="text-sm text-muted-foreground">All your contracts are fully signed.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {queue.map((c) => (
            <li key={c.id} className="glass flex flex-col gap-4 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col">
                  <span className="font-mono text-sm font-semibold text-pki">{c.id}</span>
                  <span className="truncate text-sm">{c.title}</span>
                  <span className="font-mono text-xs text-muted-foreground">{formatINR(c.value)}</span>
                </div>
                <StatusPill status={c.status} />
              </div>
              <div className="flex flex-col gap-2">
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="bg-brand-gradient h-full rounded-full" style={{ width: `${(c.signatures.length / 2) * 100}%` }} />
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">{c.signatures.length} of 2 signatures</span>
              </div>
              <ul className="flex flex-col gap-3">
                <SignerRow contract={c} role="A" />
                <SignerRow contract={c} role="B" />
              </ul>
              <Link href={`/contracts/${c.id}/sign`} className={buttonVariants({ className: 'h-9' })}>
                <PenLine /> Open signing room
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  )
}

export default function SigningPage() {
  return <AuthGate>{(profile) => <SigningQueue profile={profile} />}</AuthGate>
}
