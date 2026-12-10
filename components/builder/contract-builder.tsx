'use client'

import { useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Lock, MessageSquareText, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Clause, Language, Profile, TemplateId } from '@/lib/types'
import {
  COOL_OFF_CLAUSE,
  TEMPLATES,
  defaultClauses,
  defaultMilestones,
  formatINR,
  parseWhatsAppChat,
  runFairnessScan,
  scanStatutory,
  templateById,
  type FairnessFinding,
} from '@/lib/legal'
import { appendAuditEvent, computeContentHash, randomHex } from '@/lib/crypto'
import { generateContractId, store, useAppState } from '@/lib/store'
import { AuthGate } from '@/components/auth-gate'
import { FairnessGauge, PlainLanguagePanel, StatutoryAlert } from '@/components/legal-widgets'
import { PageShell, Pill } from '@/components/trust-ui'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

const SAMPLE_CHAT = `[10/12/26, 9:14 pm] Aarav Mehta: Bro I'll design your logo and landing page for ₹8,000
[10/12/26, 9:15 pm] Priya Sharma: Deal. What about payment?
[10/12/26, 9:16 pm] Aarav Mehta: 50% advance, rest on delivery. Delivery by Friday
[10/12/26, 9:17 pm] Priya Sharma: Ok done 👍`

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

function Builder({ profile }: { profile: Profile }) {
  const router = useRouter()
  const params = useSearchParams()
  const { contracts } = useAppState()
  const [chatOpen, setChatOpen] = useState(params.get('mode') === 'chat')
  const [chat, setChat] = useState('')
  const [template, setTemplate] = useState<TemplateId>('freelance')
  const [title, setTitle] = useState('Freelance Service Agreement')
  const [partyA, setPartyA] = useState({ name: profile.name, email: profile.email })
  const [partyB, setPartyB] = useState({ name: '', email: '' })
  const [value, setValue] = useState(0)
  const [advancePercent, setAdvancePercent] = useState(50)
  const [deliverables, setDeliverables] = useState('')
  const [deadline, setDeadline] = useState('')
  const [clauses, setClauses] = useState<Clause[]>(() => defaultClauses('freelance'))
  const [coolOff, setCoolOff] = useState(false)
  const [vaultMode, setVaultMode] = useState(false)
  const [lang, setLang] = useState<Language>('en')
  const [scan, setScan] = useState<{ score: number; findings: FairnessFinding[] } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const meta = templateById(template)
  const allClauses = coolOff ? [...clauses, COOL_OFF_CLAUSE] : clauses
  const fullText = useMemo(
    () => [title, deliverables, ...allClauses.map((c) => `${c.title} ${c.body}`)].join('\n'),
    [title, deliverables, allClauses],
  )
  const statutoryHits = useMemo(() => scanStatutory(fullText), [fullText])
  const blocked = statutoryHits.length > 0
  const ready = partyA.name && partyB.name && /\S+@\S+/.test(partyB.email) && value > 0 && deliverables.trim() && deadline

  function pickTemplate(id: TemplateId) {
    setTemplate(id)
    setTitle(`${templateById(id).name} Agreement`)
    setClauses(defaultClauses(id))
    setScan(null)
  }

  function draftFromChat() {
    if (!chat.trim()) return
    const d = parseWhatsAppChat(chat)
    pickTemplate(d.template)
    setTitle(d.title)
    if (d.partyA) setPartyA((p) => ({ ...p, name: d.partyA! }))
    if (d.partyB) setPartyB((p) => ({ ...p, name: d.partyB! }))
    if (d.value) setValue(d.value)
    if (d.advancePercent !== undefined) setAdvancePercent(d.advancePercent)
    if (d.deliverables) setDeliverables(d.deliverables)
    if (d.deadline) setDeadline(d.deadline)
    toast.success('Draft extracted from chat', { description: d.confidence.join(' · ') || 'Review the fields below' })
    setChatOpen(false)
  }

  function runScan() {
    const result = runFairnessScan({ template, deliverables, clauses: allClauses, deadline, value })
    setScan(result)
  }

  function applyFix(f: FairnessFinding) {
    const next = [...clauses, { ...f.fix, id: randomHex(4) }]
    setClauses(next)
    setScan(runFairnessScan({ template, deliverables, clauses: coolOff ? [...next, COOL_OFF_CLAUSE] : next, deadline, value }))
    toast.success(`Inserted: ${f.fix.title}`)
  }

  async function create() {
    if (blocked || !ready) return
    setSubmitting(true)
    try {
      const id = generateContractId(contracts)
      const finalScan = scan ?? runFairnessScan({ template, deliverables, clauses: allClauses, deadline, value })
      const base = {
        id,
        title,
        template,
        partyA,
        partyB,
        value,
        advancePercent,
        deliverables,
        deadline,
        clauses: allClauses,
        milestones: defaultMilestones(value, advancePercent, deadline),
        coolOff,
      }
      const contentHash = await computeContentHash(base)
      let audit = await appendAuditEvent([], {
        type: 'created',
        label: 'Contract Created',
        actor: profile.name,
        data: { contentHash, template, vaultMode, fromChat: Boolean(chat) },
      })
      audit = await appendAuditEvent(audit, {
        type: 'statutory_check',
        label: 'IT Act Schedule Check Passed',
        actor: 'EasyContract Engine',
        data: { excluded: 0 },
      })
      audit = await appendAuditEvent(audit, {
        type: 'fairness_audit',
        label: `AI Fairness Audit (${finalScan.score}/100)`,
        actor: 'EasyContract Engine',
        data: { score: finalScan.score, findings: finalScan.findings.map((f) => f.id) },
      })
      store.upsertContract({
        ...base,
        ownerEmail: profile.email,
        vaultMode,
        language: lang,
        sourceChat: vaultMode ? undefined : chat || undefined,
        fairness: { score: finalScan.score, scannedAt: new Date().toISOString(), findings: finalScan.findings.map((f) => f.title) },
        contentHash,
        version: 1,
        status: 'awaiting_signatures',
        signatures: [],
        audit,
        amendments: [],
        disputes: [],
        pdfRecords: [],
        closure: {},
        createdAt: new Date().toISOString(),
      })
      toast.success(`${id} created`, { description: 'Proceed to the Signing Room' })
      router.push(`/contracts/${id}/sign`)
    } catch (err) {
      console.error('[EasyContract] create failed', err)
      toast.error('Could not create contract')
      setSubmitting(false)
    }
  }

  return (
    <PageShell className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contract Builder</h1>
          <p className="text-sm text-muted-foreground">Draft, check against statute, audit for fairness, then send for signing.</p>
        </div>
        <Button variant="outline" onClick={() => setChatOpen((o) => !o)} aria-expanded={chatOpen}>
          <MessageSquareText /> WhatsApp Chat-to-Contract
        </Button>
      </div>

      {chatOpen && (
        <Section title="Paste a WhatsApp conversation" aside={<button type="button" className="text-xs text-pki underline" onClick={() => setChat(SAMPLE_CHAT)}>Use sample chat</button>}>
          <Textarea
            aria-label="WhatsApp chat"
            rows={6}
            value={chat}
            onChange={(e) => setChat(e.target.value)}
            placeholder={'[10/12/26, 9:14 pm] Aarav: I\'ll design your logo for ₹8,000, 50% advance, delivery by Friday'}
            className="font-mono text-xs"
          />
          <Button onClick={draftFromChat} disabled={!chat.trim()} className="self-start">
            <Wand2 /> Extract & draft contract
          </Button>
        </Section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6">
          <Section title="1. Template">
            <div role="radiogroup" aria-label="Template" className="grid gap-2 sm:grid-cols-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={template === t.id}
                  onClick={() => pickTemplate(t.id)}
                  className={cn('flex flex-col gap-0.5 rounded-lg border p-3 text-left', template === t.id ? 'border-pki bg-pki-soft' : 'hover:bg-muted')}
                >
                  <span className="text-sm font-medium">{t.name}</span>
                  <span className="text-xs leading-relaxed text-muted-foreground">{t.description}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section title="2. Parties & commercial terms">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="title">Agreement title</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <fieldset className="flex flex-col gap-2 rounded-lg border p-3">
                <legend className="px-1 text-xs font-medium text-muted-foreground">Party A — {meta.partyALabel}</legend>
                <Input aria-label="Party A name" value={partyA.name} onChange={(e) => setPartyA({ ...partyA, name: e.target.value })} placeholder="Full name" />
                <Input aria-label="Party A email" type="email" value={partyA.email} onChange={(e) => setPartyA({ ...partyA, email: e.target.value })} placeholder="Email" />
              </fieldset>
              <fieldset className="flex flex-col gap-2 rounded-lg border p-3">
                <legend className="px-1 text-xs font-medium text-muted-foreground">Party B — {meta.partyBLabel}</legend>
                <Input aria-label="Party B name" value={partyB.name} onChange={(e) => setPartyB({ ...partyB, name: e.target.value })} placeholder="Full name" />
                <Input aria-label="Party B email" type="email" value={partyB.email} onChange={(e) => setPartyB({ ...partyB, email: e.target.value })} placeholder="Email" />
              </fieldset>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="value">Value (₹)</Label>
                <Input id="value" inputMode="numeric" className="font-mono" value={value || ''} onChange={(e) => setValue(Number(e.target.value.replace(/\D/g, '')))} placeholder="8000" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="advance">Advance %</Label>
                <Input id="advance" type="number" min={0} max={100} className="font-mono" value={advancePercent} onChange={(e) => setAdvancePercent(Math.min(100, Math.max(0, Number(e.target.value))))} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="deadline">Deadline</Label>
                <Input id="deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="deliverables">Deliverables / obligations</Label>
              <Textarea id="deliverables" rows={3} value={deliverables} onChange={(e) => setDeliverables(e.target.value)} placeholder="Logo in 3 concepts, 2 revision rounds, source files (AI/SVG/PNG)" />
            </div>
          </Section>

          <Section title="3. Clauses" aside={<Button size="sm" variant="outline" onClick={() => setClauses([...clauses, { id: randomHex(4), title: 'New clause', body: '' }])}><Plus /> Add clause</Button>}>
            <ol className="flex flex-col gap-3">
              {clauses.map((c, i) => (
                <li key={c.id} className="flex flex-col gap-2 rounded-lg border p-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{i + 1}.</span>
                    <Input aria-label={`Clause ${i + 1} title`} value={c.title} onChange={(e) => setClauses(clauses.map((x) => (x.id === c.id ? { ...x, title: e.target.value } : x)))} className="h-8 font-medium" />
                    <Button size="icon-sm" variant="ghost" aria-label={`Remove clause ${i + 1}`} onClick={() => setClauses(clauses.filter((x) => x.id !== c.id))}><Trash2 /></Button>
                  </div>
                  <Textarea aria-label={`Clause ${i + 1} body`} rows={2} value={c.body} onChange={(e) => setClauses(clauses.map((x) => (x.id === c.id ? { ...x, body: e.target.value } : x)))} className="text-sm" />
                </li>
              ))}
            </ol>
            <div className="flex items-start justify-between gap-4 rounded-lg border bg-muted/50 p-3">
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="cooloff">24-hour cooling-off period</Label>
                <span className="text-xs leading-relaxed text-muted-foreground">Either party may withdraw within 24 hours of execution without liability.</span>
              </div>
              <Switch id="cooloff" checked={coolOff} onCheckedChange={setCoolOff} />
            </div>
          </Section>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-20 lg:self-start">
          <StatutoryAlert hits={statutoryHits} />

          <Section title="AI Fairness Audit" aside={<Button size="sm" variant="outline" onClick={runScan}><Sparkles /> {scan ? 'Re-scan' : 'Run scan'}</Button>}>
            {scan ? (
              <div className="flex flex-col gap-3">
                <FairnessGauge score={scan.score} />
                {scan.findings.length === 0 ? (
                  <p className="text-sm text-verified">No missing protections found.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {scan.findings.map((f) => (
                      <li key={f.id} className="flex flex-col gap-2 rounded-lg border p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium">{f.title}</span>
                          <Pill tone={f.severity === 'high' ? 'danger' : f.severity === 'medium' ? 'warning' : 'muted'}>{f.severity}</Pill>
                        </div>
                        <p className="text-xs leading-relaxed text-muted-foreground">{f.detail}</p>
                        <Button size="sm" variant="outline" className="self-start" onClick={() => applyFix(f)}>
                          <Plus /> Insert balanced clause
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">Detect missing refund policies, late-payment penalties, vague scope and one-sided liability before you sign.</p>
            )}
          </Section>

          <PlainLanguagePanel
            lang={lang}
            onLangChange={setLang}
            data={{ partyA: partyA.name, partyB: partyB.name, value, advancePercent, deliverables, deadline, coolOff }}
          />

          <div className="flex items-start justify-between gap-4 rounded-xl border bg-card p-5">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="vault" className="flex items-center gap-1.5"><Lock className="size-3.5 text-pki" aria-hidden /> Hash-Only Privacy Vault</Label>
              <span className="text-xs leading-relaxed text-muted-foreground">Only the SHA-256 fingerprint and signatures are kept on the ledger; the source chat is discarded.</span>
            </div>
            <Switch id="vault" checked={vaultMode} onCheckedChange={setVaultMode} />
          </div>

          <div className="flex flex-col gap-2">
            <Button size="lg" className="h-11" disabled={blocked || !ready || submitting} onClick={create}>
              {submitting ? 'Sealing draft…' : `Create & send for signing${value ? ` · ${formatINR(value)}` : ''}`}
            </Button>
            {blocked ? (
              <p className="text-center text-xs text-danger">Signing is disabled — this instrument requires physical registration.</p>
            ) : !ready ? (
              <p className="text-center text-xs text-muted-foreground">Fill both parties, Party B email, value, deliverables and deadline.</p>
            ) : null}
          </div>
        </aside>
      </div>
    </PageShell>
  )
}

export function ContractBuilder() {
  return <AuthGate>{(profile) => <Builder profile={profile} />}</AuthGate>
}
