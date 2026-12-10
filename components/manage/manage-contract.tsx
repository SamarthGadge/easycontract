'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, BadgeCheck, CheckCircle2, Download, FilePlus2, Fingerprint, Gavel, IndianRupee } from 'lucide-react'
import { toast } from 'sonner'
import type { Amendment, Contract, DisputeNotice, PartyRole, Profile } from '@/lib/types'
import { store, useContract } from '@/lib/store'
import { appendAuditEvent, computeContentHash, randomHex, sha256Hex } from '@/lib/crypto'
import { biometricVerify } from '@/lib/forensics'
import { performSignature } from '@/lib/signing'
import { formatINR } from '@/lib/legal'
import { formatDate, formatIST } from '@/lib/format'
import { downloadContractPdf, downloadNoDuesPdf } from '@/lib/pdf-actions'
import { AuditTimeline } from '@/components/audit-timeline'
import { HashText, LoadingBlock, PageShell, Pill, StatusPill } from '@/components/trust-ui'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const DISPUTE_LABEL: Record<DisputeNotice['category'], string> = {
  missed_deadline: 'Missed deadline',
  non_payment: 'Non-payment',
  quality: 'Quality / scope',
  other: 'Other breach',
}

async function commit(contract: Contract, patch: Partial<Contract>, event: Parameters<typeof appendAuditEvent>[1]) {
  const latest = store.getContract(contract.id) ?? contract
  const audit = await appendAuditEvent(latest.audit, event)
  store.upsertContract({ ...latest, ...patch, audit })
}

function Card({ title, icon: Icon, children }: { title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-card p-5">
      <h2 className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-pki" /> {title}</h2>
      {children}
    </section>
  )
}

function Milestones({ contract, actor }: { contract: Contract; actor: string }) {
  const [refs, setRefs] = useState<Record<string, string>>({})
  async function markPaid(mid: string) {
    const ref = (refs[mid] ?? '').trim()
    if (ref.length < 6) return toast.error('Enter a valid UPI / bank transaction reference')
    const now = new Date().toISOString()
    const m = contract.milestones.find((x) => x.id === mid)!
    await commit(
      contract,
      { milestones: contract.milestones.map((x) => (x.id === mid ? { ...x, status: 'paid' as const, txnRef: ref, paidAt: now } : x)) },
      { type: 'milestone_paid', label: `Milestone Paid: ${m.title}`, actor, data: { amount: m.amount, txnRef: ref } },
    )
    toast.success(`${m.title} marked paid`, { description: `Txn ${ref}` })
  }
  return (
    <Card title="Milestone & payment tracker" icon={IndianRupee}>
      <ul className="flex flex-col gap-3">
        {contract.milestones.map((m) => (
          <li key={m.id} className="flex flex-col gap-2 rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col">
                <span className="text-sm font-medium">{m.title}</span>
                <span className="text-xs text-muted-foreground">Due {formatDate(m.dueDate)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm">{formatINR(m.amount)}</span>
                {m.status === 'paid' ? <Pill tone="verified">Paid</Pill> : <Pill tone="warning">Pending</Pill>}
              </div>
            </div>
            {m.status === 'paid' ? (
              <span className="font-mono text-xs text-muted-foreground">Ref {m.txnRef} · {m.paidAt && formatIST(m.paidAt)}</span>
            ) : (
              <div className="flex gap-2">
                <Input
                  aria-label={`Transaction reference for ${m.title}`}
                  placeholder="UPI / UTR reference ID"
                  className="h-8 font-mono text-xs"
                  value={refs[m.id] ?? ''}
                  onChange={(e) => setRefs({ ...refs, [m.id]: e.target.value })}
                  disabled={contract.status === 'closed'}
                />
                <Button size="sm" onClick={() => markPaid(m.id)} disabled={contract.status === 'closed'}>Mark paid</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Amendments({ contract, actor }: { contract: Contract; actor: string }) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  async function propose() {
    if (!title.trim() || !body.trim()) return
    const a: Amendment = { id: randomHex(4), version: contract.version + 1, title, body, proposedBy: 'A', proposedAt: new Date().toISOString(), status: 'pending' }
    await commit(contract, { amendments: [...contract.amendments, a] }, { type: 'amendment_proposed', label: `Amendment Proposed (v${a.version})`, actor, data: { title, body } })
    setTitle('')
    setBody('')
    toast.success('Amendment proposed', { description: 'Awaiting Party B biometric + PKI approval' })
  }

  async function approve(a: Amendment) {
    setBusy(a.id)
    try {
      const clauses = [...contract.clauses, { id: randomHex(4), title: `Addendum v${a.version}: ${a.title}`, body: a.body }]
      const newHash = await computeContentHash({ ...contract, clauses })
      const approval = await performSignature(contract, 'B', newHash)
      await commit(
        contract,
        {
          clauses,
          contentHash: newHash,
          version: a.version,
          amendments: contract.amendments.map((x) => (x.id === a.id ? { ...x, status: 'approved' as const, approval } : x)),
        },
        { type: 'amendment_approved', label: `Amendment Approved — Version ${a.version}`, actor: approval.signerName, data: { newHash, publicKey: approval.publicKeyHex.slice(0, 32), signature: approval.signatureHex.slice(0, 32) } },
      )
      toast.success(`Version ${a.version} sealed into the hash chain`)
    } catch (err) {
      toast.error('Approval cancelled', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card title="Mutual amendment addendum" icon={FilePlus2}>
      {contract.amendments.length > 0 && (
        <ul className="flex flex-col gap-2">
          {contract.amendments.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">v{a.version} · {a.title}</span>
                <Pill tone={a.status === 'approved' ? 'verified' : a.status === 'rejected' ? 'danger' : 'warning'}>{a.status}</Pill>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{a.body}</p>
              {a.status === 'pending' && (
                <Button size="sm" className="self-start" disabled={busy !== null} onClick={() => approve(a)}>
                  <Fingerprint /> {busy === a.id ? 'Verifying…' : `Approve as Party B (${contract.partyB.name})`}
                </Button>
              )}
              {a.approval && <HashText value={a.approval.signatureHex} label="Approval signature" />}
            </li>
          ))}
        </ul>
      )}
      {contract.status !== 'closed' && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="am-title">Propose a change</Label>
          <Input id="am-title" placeholder="e.g. Deadline extended by 3 days" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea aria-label="Amendment text" rows={2} placeholder="Describe the amended terms" value={body} onChange={(e) => setBody(e.target.value)} />
          <Button variant="outline" size="sm" className="self-start" onClick={propose} disabled={!title.trim() || !body.trim()}>Propose amendment</Button>
        </div>
      )}
    </Card>
  )
}

function Disputes({ contract, actor, role }: { contract: Contract; actor: string; role: PartyRole }) {
  const [category, setCategory] = useState<DisputeNotice['category']>('missed_deadline')
  const [description, setDescription] = useState('')
  const [cureDays, setCureDays] = useState(7)

  async function raise() {
    if (description.trim().length < 10) return toast.error('Describe the breach in at least 10 characters')
    const d: DisputeNotice = { id: randomHex(4), raisedBy: role, category, description, cureDays, raisedAt: new Date().toISOString(), status: 'open' }
    await commit(contract, { disputes: [...contract.disputes, d], status: 'disputed' }, { type: 'dispute', label: `Formal Breach Notice: ${DISPUTE_LABEL[category]}`, actor, data: { category, description, cureDays } })
    setDescription('')
    toast.warning('Formal breach notice served', { description: `${cureDays}-day cure period started` })
  }

  async function resolve(id: string) {
    const disputes = contract.disputes.map((d) => (d.id === id ? { ...d, status: 'resolved' as const, resolvedAt: new Date().toISOString() } : d))
    const stillOpen = disputes.some((d) => d.status === 'open')
    await commit(contract, { disputes, status: stillOpen ? 'disputed' : 'executed' }, { type: 'dispute_resolved', label: 'Dispute Resolved', actor, data: { id } })
    toast.success('Dispute marked resolved')
  }

  return (
    <Card title="Formal dispute / breach notice" icon={Gavel}>
      {contract.disputes.map((d) => (
        <div key={d.id} className="flex flex-col gap-1.5 rounded-lg border p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">{DISPUTE_LABEL[d.category]} · by Party {d.raisedBy}</span>
            <Pill tone={d.status === 'open' ? 'danger' : 'verified'}>{d.status}</Pill>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">{d.description}</p>
          <span className="font-mono text-xs text-muted-foreground">{formatIST(d.raisedAt)} · cure {d.cureDays} days</span>
          {d.status === 'open' && <Button size="sm" variant="outline" className="self-start" onClick={() => resolve(d.id)}>Mark resolved</Button>}
        </div>
      ))}
      {contract.status !== 'closed' && (
        <div className="flex flex-col gap-2">
          <div className="grid gap-2 sm:grid-cols-[1fr_7rem]">
            <select aria-label="Breach category" value={category} onChange={(e) => setCategory(e.target.value as DisputeNotice['category'])} className="h-9 rounded-md border bg-background px-2 text-sm">
              {Object.entries(DISPUTE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <Input aria-label="Cure period in days" type="number" min={1} max={60} value={cureDays} onChange={(e) => setCureDays(Math.max(1, Number(e.target.value)))} />
          </div>
          <Textarea aria-label="Breach description" rows={2} placeholder="e.g. Final logo files not delivered by the agreed deadline of 18 Dec." value={description} onChange={(e) => setDescription(e.target.value)} />
          <Button variant="destructive" size="sm" className="self-start" onClick={raise}><AlertTriangle /> Serve breach notice</Button>
        </div>
      )}
    </Card>
  )
}

function Closure({ contract }: { contract: Contract }) {
  const [busy, setBusy] = useState<PartyRole | null>(null)
  const allPaid = contract.milestones.every((m) => m.status === 'paid')
  const openDispute = contract.disputes.some((d) => d.status === 'open')

  async function signOff(role: PartyRole) {
    const who = role === 'A' ? contract.partyA : contract.partyB
    setBusy(role)
    try {
      const challenge = await sha256Hex(`no-dues:${contract.id}:${contract.contentHash}:${role}`)
      const bio = await biometricVerify(challenge, who)
      const at = new Date().toISOString()
      const latest = store.getContract(contract.id) ?? contract
      const closure = { ...latest.closure, [role]: { at, credentialId: bio.credentialId } }
      const done = Boolean(closure.A && closure.B)
      await commit(
        latest,
        { closure: done ? { ...closure, closedAt: at } : closure, status: done ? 'closed' : latest.status },
        { type: 'closure', label: `No-Dues Sign-off: ${who.name}${done ? ' — Contract Closed' : ''}`, actor: who.name, data: { role, credentialId: bio.credentialId, mode: bio.mode } },
      )
      toast.success(done ? 'Contract closed — Trust Scores boosted' : `Party ${role} signed off`)
    } catch (err) {
      toast.error('Sign-off cancelled', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card title="Closure & No-Dues certificate" icon={BadgeCheck}>
      {contract.status === 'closed' ? (
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-2 text-sm text-verified"><CheckCircle2 className="size-4" /> Fulfilled & closed on {contract.closure.closedAt && formatIST(contract.closure.closedAt)}</p>
          <Button onClick={() => downloadNoDuesPdf(contract)}><Download /> Download Fulfillment & No-Dues PDF</Button>
          {contract.closure.noDuesSha256 && <HashText value={contract.closure.noDuesSha256} label="No-Dues PDF hash" />}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {(!allPaid || openDispute) && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {!allPaid ? 'All milestones must be marked paid' : 'Open disputes must be resolved'} before both parties can sign off.
            </p>
          )}
          {(['A', 'B'] as const).map((r) => {
            const who = r === 'A' ? contract.partyA : contract.partyB
            const done = contract.closure[r]
            return (
              <div key={r} className="flex items-center justify-between gap-2 rounded-lg border p-3">
                <span className="text-sm">Party {r} · {who.name}</span>
                {done ? (
                  <Pill tone="verified">Signed off</Pill>
                ) : (
                  <Button size="sm" disabled={!allPaid || openDispute || busy !== null} onClick={() => signOff(r)}>
                    <Fingerprint /> {busy === r ? 'Verifying…' : 'Biometric sign-off'}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

export function ManageContract({ id, profile }: { id: string; profile: Profile }) {
  const { ready, contract } = useContract(id)
  if (!ready) return <LoadingBlock />
  if (!contract) {
    return (
      <PageShell className="flex flex-col items-center gap-3 py-20 text-center">
        <h1 className="text-xl font-semibold">Contract {id} not found</h1>
        <Link href="/dashboard" className={buttonVariants()}>Back to dashboard</Link>
      </PageShell>
    )
  }
  if (contract.signatures.length < 2) {
    return (
      <PageShell className="flex flex-col items-center gap-3 py-20 text-center">
        <h1 className="text-xl font-semibold">Not yet executed</h1>
        <p className="text-sm text-muted-foreground">Both parties must sign before lifecycle management unlocks.</p>
        <Link href={`/contracts/${id}/sign`} className={buttonVariants()}>Go to Signing Room</Link>
      </PageShell>
    )
  }
  const role: PartyRole = contract.partyB.email === profile.email ? 'B' : 'A'

  return (
    <PageShell className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-sm font-semibold text-pki">{contract.id} · v{contract.version}</span>
          <h1 className="text-balance text-2xl font-semibold tracking-tight">{contract.title}</h1>
          <p className="text-sm text-muted-foreground">{contract.partyA.name} ↔ {contract.partyB.name} · {formatINR(contract.value)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={contract.status} />
          <Button variant="outline" size="sm" onClick={() => downloadContractPdf(contract)}><Download /> 3-Page PDF</Button>
          <Link href={`/verify?id=${contract.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>Verify</Link>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Milestones contract={contract} actor={profile.name} />
          <Closure contract={contract} />
        </div>
        <div className="flex flex-col gap-6">
          <Amendments contract={contract} actor={profile.name} />
          <Disputes contract={contract} actor={profile.name} role={role} />
        </div>
      </div>
      <section className="flex flex-col gap-3 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Hash-chained audit trail</h2>
        <AuditTimeline audit={contract.audit} />
      </section>
    </PageShell>
  )
}
