'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { FileUp, Search, ShieldAlert, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import type { Contract } from '@/lib/types'
import { useAppState } from '@/lib/store'
import { sha256Hex, verifySignature } from '@/lib/crypto'
import { formatIST } from '@/lib/format'
import { AuditTimeline, useChainStatus } from '@/components/audit-timeline'
import { Field, HashText, PageShell, Pill, StatusPill } from '@/components/trust-ui'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

function useSignatureChecks(contract: Contract | null) {
  const [checks, setChecks] = useState<Record<string, boolean>>({})
  useEffect(() => {
    if (!contract) return
    let alive = true
    Promise.all(
      contract.signatures.map(async (s) => [s.party, await verifySignature(s.publicKeyHex, s.signatureHex, s.signedHash)] as const),
    ).then((r) => alive && setChecks(Object.fromEntries(r)))
    return () => {
      alive = false
    }
  }, [contract])
  return checks
}

function ContractRecord({ contract }: { contract: Contract }) {
  const { data: chain = null } = useChainStatus(contract.audit)
  const sigChecks = useSignatureChecks(contract)
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="font-mono text-sm font-semibold text-pki">{contract.id} · v{contract.version}</span>
            <h2 className="text-lg font-semibold">{contract.title}</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusPill status={contract.status} />
            {chain === null ? <Pill tone="muted">Checking chain…</Pill> : chain.valid ? <Pill tone="verified">Hash chain intact</Pill> : <Pill tone="danger">Chain broken at #{(chain.brokenAt ?? 0) + 1}</Pill>}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Original contract SHA-256</span>
          <HashText value={contract.contentHash} truncate={false} label="Contract hash" />
        </div>
        {contract.pdfRecords.length > 0 && (
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Sealed PDF fingerprints</span>
            {contract.pdfRecords.map((r) => (
              <div key={r.sha256} className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-muted-foreground">v{r.version} · {formatIST(r.generatedAt)}</span>
                <HashText value={r.sha256} label="PDF hash" />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Verified signers</h2>
        {contract.signatures.length === 0 && <p className="text-sm text-muted-foreground">No signatures yet.</p>}
        {contract.signatures.map((s) => (
          <div key={s.party} className="flex flex-col gap-3 rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium">Party {s.party} · {s.signerName}</span>
              {sigChecks[s.party] === undefined ? <Pill tone="muted">Verifying ECDSA…</Pill> : sigChecks[s.party] ? <Pill tone="verified">ECDSA signature valid</Pill> : <Pill tone="danger">Signature invalid</Pill>}
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              <Field label="Signed (IST)"><span className="font-mono text-xs">{formatIST(s.signedAt)}</span></Field>
              <Field label="GPS"><span className="font-mono text-xs">{s.telemetry.gps ? `${s.telemetry.gps.lat.toFixed(5)}, ${s.telemetry.gps.lng.toFixed(5)}` : s.telemetry.gpsStatus}</span></Field>
              <Field label="IP address"><span className="font-mono text-xs">{s.telemetry.ip}</span></Field>
              <Field label="Biometric"><span className="text-xs">{s.webauthnMode === 'platform' ? 'Native WebAuthn' : 'Simulated sensor'}</span></Field>
            </dl>
            <HashText value={s.publicKeyHex} label="Public key" />
            <HashText value={s.signatureHex} label="Signature" />
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Audit trail</h2>
        <AuditTimeline audit={contract.audit} />
      </section>
    </div>
  )
}

function PdfDetector({ contracts, onMatch }: { contracts: Contract[]; onMatch: (c: Contract) => void }) {
  const [dragging, setDragging] = useState(false)
  const [result, setResult] = useState<{ uploaded: string; expected: string | null; match: Contract | null; name: string } | null>(null)

  async function handle(file: File) {
    if (file.type && file.type !== 'application/pdf') return toast.error('Please upload a PDF file')
    const t = toast.loading('Computing SHA-256 of uploaded PDF…')
    const uploaded = await sha256Hex(await file.arrayBuffer())
    const match = contracts.find((c) => c.pdfRecords.some((r) => r.sha256 === uploaded)) ?? null
    const guessId = file.name.match(/EC-\d{4}-\d+/)?.[0]
    const guess = contracts.find((c) => c.id === guessId)
    const expected = match ? uploaded : guess?.pdfRecords.at(-1)?.sha256 ?? null
    setResult({ uploaded, expected, match, name: file.name })
    if (match) {
      toast.success('Authentic document', { id: t })
      onMatch(match)
    } else {
      toast.error('Hash mismatch — document not authentic', { id: t })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          const f = e.dataTransfer.files[0]
          if (f) handle(f)
        }}
        className={cn('flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center', dragging ? 'border-pki bg-pki-soft' : 'hover:bg-muted/50')}
      >
        <FileUp className="size-6 text-pki" aria-hidden />
        <span className="text-sm font-medium">Drop an EasyContract PDF here, or click to choose</span>
        <span className="text-xs text-muted-foreground">Hashed locally in your browser — the file never leaves your device.</span>
        <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => e.target.files?.[0] && handle(e.target.files[0])} />
      </label>

      {result && (result.match ? (
        <div role="status" className="flex flex-col gap-2 rounded-xl border border-verified/40 bg-verified-soft p-5 text-verified">
          <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5" aria-hidden /> AUTHENTIC & UNALTERED — 100% CRYPTOGRAPHIC & BSA SECTION 63 MATCH</p>
          <HashText value={result.uploaded} truncate={false} label="Matched SHA-256" />
        </div>
      ) : (
        <div role="alert" className="flex animate-pulse flex-col gap-3 rounded-xl border-2 border-danger bg-danger-soft p-5 text-danger motion-reduce:animate-none">
          <p className="flex items-center gap-2 font-semibold"><ShieldAlert className="size-5" aria-hidden /> WARNING: DOCUMENT TAMPERED / SHA-256 HASH MISMATCH</p>
          <div className="flex flex-col gap-1 text-xs">
            <span>Expected (stored)</span>
            <HashText value={result.expected ?? 'No sealed record found for this file'} truncate={false} />
            <span className="mt-1">Uploaded ({result.name})</span>
            <HashText value={result.uploaded} truncate={false} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function VerifyPortal() {
  const params = useSearchParams()
  const router = useRouter()
  const { contracts, ready: hydrated } = useAppState()
  const [query, setQuery] = useState(params.get('id') ?? '')
  const [mode, setMode] = useState<'id' | 'pdf'>('id')
  const activeId = params.get('id')?.toUpperCase() ?? ''
  const contract = activeId ? contracts.find((c) => c.id === activeId) ?? null : null

  return (
    <PageShell className="flex max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Public Verification Portal</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">Verify any EasyContract agreement by ID or detect tampering by uploading the PDF. No login required.</p>
      </div>

      <div role="tablist" aria-label="Verification mode" className="flex gap-1 self-start rounded-lg border bg-muted p-1">
        {(['id', 'pdf'] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} type="button" onClick={() => setMode(m)} className={cn('rounded-md px-3 py-1.5 text-sm font-medium', mode === m ? 'bg-card shadow-sm' : 'text-muted-foreground')}>
            {m === 'id' ? 'Verify by Contract ID' : 'PDF Tamper Detector'}
          </button>
        ))}
      </div>

      {mode === 'id' ? (
        <div className="flex flex-col gap-6">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              router.replace(`/verify?id=${encodeURIComponent(query.trim().toUpperCase())}`)
            }}
          >
            <Input aria-label="Contract ID" placeholder="EC-2026-0001" className="font-mono" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Button type="submit"><Search /> Verify</Button>
          </form>
          {activeId && hydrated && !contract && (
            <p role="alert" className="rounded-lg border border-danger/40 bg-danger-soft p-4 text-sm text-danger">No contract with ID {activeId} exists on this ledger.</p>
          )}
          {contract && <ContractRecord contract={contract} />}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <PdfDetector contracts={contracts} onMatch={(c) => router.replace(`/verify?id=${c.id}`)} />
          {contract && <ContractRecord contract={contract} />}
        </div>
      )}
    </PageShell>
  )
}
