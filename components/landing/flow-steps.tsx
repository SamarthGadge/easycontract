'use client'

import { useState } from 'react'
import { FileCheck2, Fingerprint, MessageSquareText, Scale } from 'lucide-react'
import { cn } from '@/lib/utils'

const STEPS = [
  {
    icon: MessageSquareText,
    title: 'Paste Chat / Draft & Statutory Check',
    body: 'Paste a raw WhatsApp thread. The parser extracts parties, amount, advance, deliverables and deadline. A live scanner blocks instruments excluded by the IT Act First Schedule — wills, property sale deeds, PoA, trust deeds and promissory notes.',
    sample: '"Bro I\'ll design your logo for ₹8,000, 50% advance, delivery by Friday"',
  },
  {
    icon: Scale,
    title: 'AI Fairness & Bilingual Review',
    body: 'The fairness auditor flags missing refund policies, late-payment penalties, vague scope and one-sided liability, with one-click balanced clauses. Both parties read a plain-language summary in English, Hindi or Marathi.',
    sample: 'Fairness 64 → 100 after 3 balanced clauses inserted',
  },
  {
    icon: Fingerprint,
    title: 'WebAuthn Biometric + PKI + Forensic Sign',
    body: 'Each signer passes a native fingerprint / Face ID prompt, then the browser generates an ECDSA P-256 key pair and signs the contract SHA-256. GPS, IP, device fingerprint and IST timestamp are locked into a hash-chained audit log.',
    sample: 'Event Hash = SHA256(Previous Hash + Event Data + Timestamp)',
  },
  {
    icon: FileCheck2,
    title: 'BSA Section 63 PDF & Live Tamper Check',
    body: 'A 3-page PDF — agreement, forensic & PKI certificate, and Section 63 BSA evidence certificate — is generated with a QR code. Its SHA-256 is stored, so changing even one comma is detected on the public verify portal.',
    sample: 'QR → /verify?id=EC-2026-8492',
  },
]

export function FlowSteps() {
  const [active, setActive] = useState(0)
  const step = STEPS[active]
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
      <ol className="flex flex-col gap-2">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={active === i}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors',
                active === i ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
              )}
            >
              <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-md', active === i ? 'bg-primary-foreground/10' : 'bg-pki-soft text-pki')}>
                <s.icon className="size-4" aria-hidden />
              </span>
              <span className="flex flex-col">
                <span className={cn('font-mono text-xs', active === i ? 'text-primary-foreground/60' : 'text-muted-foreground')}>Step {i + 1}</span>
                <span className="text-sm font-medium">{s.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="flex flex-col justify-between gap-6 rounded-xl border bg-card p-6" aria-live="polite">
        <div className="flex flex-col gap-3">
          <step.icon className="size-6 text-pki" aria-hidden />
          <h3 className="text-xl font-semibold">{step.title}</h3>
          <p className="text-pretty leading-relaxed text-muted-foreground">{step.body}</p>
        </div>
        <p className="rounded-md border bg-muted px-3 py-2 font-mono text-xs leading-relaxed">{step.sample}</p>
      </div>
    </div>
  )
}
