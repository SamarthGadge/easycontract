'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Download, Fingerprint, KeyRound, MapPin, Radar, Settings2 } from 'lucide-react'
import { toast } from 'sonner'
import type { ForensicTelemetry, LivenessRecord, PartyRole, Profile } from '@/lib/types'
import { store, useContract } from '@/lib/store'
import { appendAuditEvent } from '@/lib/crypto'
import { captureTelemetry } from '@/lib/forensics'
import { performSignature, type SignStep } from '@/lib/signing'
import { formatINR, plainSummary, templateById } from '@/lib/legal'
import { formatDate, formatIST } from '@/lib/format'
import { downloadContractPdf } from '@/lib/pdf-actions'
import { AuditTimeline } from '@/components/audit-timeline'
import { LivenessRecorder } from '@/components/liveness-recorder'
import { Field, HashText, LoadingBlock, PageShell, Pill, StatusPill } from '@/components/trust-ui'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const STEP_LABEL: Record<SignStep, string> = {
  telemetry: 'Locking forensic telemetry…',
  biometric: 'Waiting for fingerprint / Face ID…',
  pki: 'Generating ECDSA P-256 key & signing hash…',
  done: 'Sealed',
}

function TelemetryPanel({ t }: { t: ForensicTelemetry }) {
  return (
    <dl className="grid gap-3 rounded-lg border bg-muted/40 p-3 sm:grid-cols-2">
      <Field label="GPS">
        <span className="flex items-center gap-1 font-mono text-xs">
          <MapPin className="size-3 text-pki" aria-hidden />
          {t.gps ? `${t.gps.lat.toFixed(5)}, ${t.gps.lng.toFixed(5)} (±${Math.round(t.gps.accuracy)}m)` : t.gpsStatus}
        </span>
      </Field>
      <Field label="Public IP"><span className="font-mono text-xs">{t.ip} <span className="text-muted-foreground">({t.ipSource})</span></span></Field>
      <Field label="Device"><span className="text-xs">{t.device.os} · {t.device.browser} · {t.device.screen}</span></Field>
      <Field label="Timestamp (IST)"><span className="font-mono text-xs">{t.ist}</span></Field>
    </dl>
  )
}

export function SigningRoom({ id, profile }: { id: string; profile: Profile }) {
  const { ready, contract } = useContract(id)
  const [actingAs, setActingAs] = useState<PartyRole | null>(null)
  const [telemetry, setTelemetry] = useState<ForensicTelemetry | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [liveness, setLiveness] = useState<LivenessRecord | undefined>()
  const [agreed, setAgreed] = useState(false)
  const [step, setStep] = useState<SignStep | null>(null)

  if (!ready) return <LoadingBlock />
  if (!contract) {
    return (
      <PageShell className="flex flex-col items-center gap-3 py-20 text-center">
        <h1 className="text-xl font-semibold">Contract {id} not found</h1>
        <Link href="/dashboard" className={buttonVariants()}>Back to dashboard</Link>
      </PageShell>
    )
  }

  const myRole: PartyRole | null = contract.partyA.email === profile.email ? 'A' : contract.partyB.email === profile.email ? 'B' : null
  const signedParties = new Set(contract.signatures.map((s) => s.party))
  const party: PartyRole = actingAs ?? (myRole && !signedParties.has(myRole) ? myRole : signedParties.has('A') ? 'B' : 'A')
  const signer = party === 'A' ? contract.partyA : contract.partyB
  const executed = contract.signatures.length >= 2
  const canSign = !signedParties.has(party) && !executed

  async function capture() {
    setCapturing(true)
    try {
      setTelemetry(await captureTelemetry())
    } finally {
      setCapturing(false)
    }
  }

  async function sign() {
    if (!contract || !telemetry || !agreed) return
    try {
      const sig = await performSignature(contract, party, contract.contentHash, { liveness, telemetry, onStep: setStep })
      const latest = store.getContract(contract.id) ?? contract
      const signatures = [...latest.signatures, sig]
      let audit = await appendAuditEvent(latest.audit, {
        type: 'signature',
        label: `Signed by ${sig.signerName} (Party ${party})`,
        actor: sig.signerName,
        data: {
          party,
          publicKey: sig.publicKeyHex.slice(0, 32),
          signature: sig.signatureHex.slice(0, 32),
          webauthn: sig.webauthnMode,
          ip: sig.telemetry.ip,
          gps: sig.telemetry.gps,
          liveness: sig.liveness?.clipSha256 ?? null,
        },
      })
      const nowExecuted = signatures.length >= 2
      if (nowExecuted) {
        audit = await appendAuditEvent(audit, {
          type: 'executed',
          label: 'Contract Executed',
          actor: 'EasyContract Engine',
          data: { contentHash: latest.contentHash, signers: signatures.map((s) => s.signerName) },
        })
      }
      store.upsertContract({
        ...latest,
        signatures,
        audit,
        status: nowExecuted ? 'executed' : 'partially_signed',
        executedAt: nowExecuted ? sig.signedAt : latest.executedAt,
      })
      toast.success(nowExecuted ? 'Contract fully executed' : `Signed as Party ${party}`, {
        description: sig.webauthnMode === 'platform' ? 'Native biometric verified' : 'Simulated biometric (no platform authenticator)',
      })
      setTelemetry(null)
      setLiveness(undefined)
      setAgreed(false)
      setActingAs(null)
    } catch (err) {
      console.error('[EasyContract] signing failed', err)
      toast.error('Signing cancelled', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setStep(null)
    }
  }

  const summary = plainSummary(contract.language, {
    partyA: contract.partyA.name,
    partyB: contract.partyB.name,
    value: contract.value,
    advancePercent: contract.advancePercent,
    deliverables: contract.deliverables,
    deadline: contract.deadline,
    coolOff: contract.coolOff,
  })

  return (
    <PageShell className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-sm font-semibold text-pki">{contract.id}</span>
          <h1 className="text-balance text-2xl font-semibold tracking-tight">Signing Room</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={contract.status} />
          {contract.vaultMode && <Pill tone="pki">Hash-Only Vault</Pill>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-6">
          <article className="flex flex-col gap-4 rounded-xl border bg-card p-5">
            <h2 className="text-lg font-semibold">{contract.title}</h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              <Field label={`Party A — ${templateById(contract.template).partyALabel}`}>{contract.partyA.name}</Field>
              <Field label={`Party B — ${templateById(contract.template).partyBLabel}`}>{contract.partyB.name}</Field>
              <Field label="Value"><span className="font-mono">{formatINR(contract.value)}</span> <span className="text-xs text-muted-foreground">({contract.advancePercent}% advance)</span></Field>
              <Field label="Deadline">{formatDate(contract.deadline)}</Field>
            </dl>
            <p className="text-sm leading-relaxed"><span className="font-medium">Deliverables: </span>{contract.deliverables}</p>
            <ol className="flex flex-col gap-3 border-t pt-4">
              {contract.clauses.map((c, i) => (
                <li key={c.id} className="text-sm leading-relaxed">
                  <span className="font-medium">{i + 1}. {c.title}. </span>
                  <span className="text-muted-foreground">{c.body}</span>
                </li>
              ))}
            </ol>
            <div className="flex flex-col gap-1.5 rounded-lg bg-muted/50 p-3" lang={contract.language}>
              <span className="text-xs font-medium text-muted-foreground">Plain-language summary</span>
              <ul className="flex flex-col gap-1 text-sm leading-relaxed">
                {summary.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
            <div className="flex flex-col gap-1 border-t pt-3">
              <span className="text-xs text-muted-foreground">Contract SHA-256 (what you sign)</span>
              <HashText value={contract.contentHash} label="Contract hash" truncate={false} />
            </div>
          </article>

          <section aria-labelledby="sigs" className="flex flex-col gap-3 rounded-xl border bg-card p-5">
            <h2 id="sigs" className="font-semibold">Signatures</h2>
            {(['A', 'B'] as const).map((p) => {
              const s = contract.signatures.find((x) => x.party === p)
              const who = p === 'A' ? contract.partyA : contract.partyB
              return (
                <div key={p} className={cn('flex flex-col gap-2 rounded-lg border p-3', s && 'border-verified/30 bg-verified-soft/50')}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">Party {p} · {who.name}</span>
                    {s ? <Pill tone="verified"><CheckCircle2 className="size-3" /> Signed</Pill> : <Pill tone="warning">Pending</Pill>}
                  </div>
                  {s && (
                    <div className="flex flex-col gap-1 text-xs">
                      <span className="text-muted-foreground">{formatIST(s.signedAt)} · {s.webauthnMode === 'platform' ? 'Native biometric' : 'Simulated biometric'} · IP {s.telemetry.ip}</span>
                      <HashText value={s.publicKeyHex} label="Public key" />
                      <HashText value={s.signatureHex} label="ECDSA signature" />
                    </div>
                  )}
                </div>
              )
            })}
          </section>

          <section aria-labelledby="audit" className="flex flex-col gap-3 rounded-xl border bg-card p-5">
            <h2 id="audit" className="font-semibold">Hash-chained audit trail</h2>
            <AuditTimeline audit={contract.audit} />
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          {executed ? (
            <div className="flex flex-col gap-3 rounded-xl border border-verified/30 bg-card p-5">
              <h2 className="flex items-center gap-2 font-semibold text-verified"><CheckCircle2 className="size-4" aria-hidden /> Fully executed</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">Both parties have signed. Download the 3-page court-ready PDF with forensic and Section 63 BSA certificates.</p>
              <Button size="lg" className="h-10" onClick={() => downloadContractPdf(contract)}><Download /> Download 3-Page PDF</Button>
              <Link href={`/contracts/${contract.id}/manage`} className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-10' })}><Settings2 /> Manage / No-Dues</Link>
              <Link href={`/verify?id=${contract.id}`} className="text-center text-xs text-pki underline">Open public verification</Link>
            </div>
          ) : (
            <div className="flex flex-col gap-4 rounded-xl border bg-card p-5">
              <div className="flex flex-col gap-2">
                <h2 className="font-semibold">Sign as Party {party} · {signer.name}</h2>
                {(['A', 'B'] as const).some((p) => p !== party && !signedParties.has(p)) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-auto whitespace-normal border-dashed py-2 text-left text-xs"
                    onClick={() => {
                      const other: PartyRole = party === 'A' ? 'B' : 'A'
                      setActingAs(other)
                      setTelemetry(null)
                      setAgreed(false)
                      toast.info(`Switched to Party ${other} view`, { description: (other === 'A' ? contract.partyA : contract.partyB).name })
                    }}
                  >
                    Switch to Counterparty (Party {party === 'A' ? 'B' : 'A'}) View to Complete Signing
                  </Button>
                )}
              </div>

              <ol className="flex flex-col gap-4">
                <li className="flex flex-col gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium"><Radar className="size-4 text-pki" aria-hidden /> 1. Forensic telemetry</span>
                  {telemetry ? (
                    <TelemetryPanel t={telemetry} />
                  ) : (
                    <Button variant="outline" onClick={capture} disabled={capturing}>
                      {capturing ? 'Capturing GPS, IP & device…' : 'Capture GPS, IP & device fingerprint'}
                    </Button>
                  )}
                </li>
                <li className="flex flex-col gap-2">
                  <span className="text-sm font-medium">2. Liveness consent <span className="font-normal text-muted-foreground">(optional)</span></span>
                  <LivenessRecorder value={liveness} onChange={setLiveness} />
                </li>
                <li className="flex flex-col gap-2">
                  <label className="flex items-start gap-2 text-sm leading-relaxed">
                    <input type="checkbox" className="mt-1 size-4 accent-primary" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                    I, {signer.name}, have read the agreement and intend to be legally bound by my electronic signature under Section 3A of the IT Act, 2000.
                  </label>
                </li>
              </ol>

              <Button size="lg" className="h-11" disabled={!canSign || !telemetry || !agreed || step !== null} onClick={sign}>
                {step ? STEP_LABEL[step] : <><Fingerprint /> Verify Thumbprint & Cryptographically Sign</>}
              </Button>
              <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                <KeyRound className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                A non-extractable ECDSA P-256 key is generated on this device and discarded after signing — only the public key and signature are stored.
              </p>
            </div>
          )}
        </aside>
      </div>
    </PageShell>
  )
}
