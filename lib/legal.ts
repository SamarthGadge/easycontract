import type { Clause, Language, Milestone, TemplateId } from './types'
import { randomHex } from './crypto'

export const TEMPLATES: { id: TemplateId; name: string; description: string; partyALabel: string; partyBLabel: string }[] = [
  { id: 'freelance', name: 'Freelance Service', description: 'Design, development, writing or consulting work with milestones.', partyALabel: 'Service Provider', partyBLabel: 'Client' },
  { id: 'rental', name: 'Rental / Security Deposit', description: 'Short-term rental of rooms, equipment or vehicles with refundable deposit.', partyALabel: 'Owner / Lessor', partyBLabel: 'Tenant / Lessee' },
  { id: 'loan', name: 'Personal Loan / IOU', description: 'Friendly loan with a repayment schedule. Not a negotiable promissory note.', partyALabel: 'Lender', partyBLabel: 'Borrower' },
  { id: 'event', name: 'Event Vendor / Sponsorship', description: 'Catering, decor, photography or sponsorship deliverables for an event.', partyALabel: 'Vendor / Sponsor', partyBLabel: 'Organiser' },
  { id: 'custom', name: 'Custom Agreement', description: 'Start from a minimal skeleton and write your own clauses.', partyALabel: 'Party A', partyBLabel: 'Party B' },
]

export function templateById(id: TemplateId) {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[4]
}

const clause = (title: string, body: string): Clause => ({ id: randomHex(4), title, body })

export function defaultClauses(template: TemplateId): Clause[] {
  switch (template) {
    case 'freelance':
      return [
        clause('Scope of Work', 'Party A shall deliver the deliverables described in this agreement to Party B by the agreed deadline.'),
        clause('Payment Terms', 'Party B shall pay the agreed fee as per the milestone schedule. The advance is payable before work begins.'),
        clause('Intellectual Property', 'All rights in the final deliverables transfer to Party B upon receipt of full and final payment.'),
      ]
    case 'rental':
      return [
        clause('Rental Property', 'Party A grants Party B the temporary right to use the property/asset described in this agreement.'),
        clause('Security Deposit', 'Party B shall pay a refundable security deposit, returnable within 7 days of vacating, less documented damages.'),
        clause('Use & Care', 'Party B shall keep the asset in good condition, reasonable wear and tear excepted.'),
      ]
    case 'loan':
      return [
        clause('Principal Amount', 'Party A lends Party B the principal amount stated in this agreement, transferred via traceable UPI/bank transfer.'),
        clause('Repayment', 'Party B shall repay the principal in accordance with the repayment schedule below.'),
      ]
    case 'event':
      return [
        clause('Event Deliverables', 'Party A shall provide the services and deliverables described in this agreement on the event date.'),
        clause('Payment Terms', 'Party B shall pay the agreed amount as per the milestone schedule.'),
      ]
    default:
      return [clause('Terms', 'The parties agree to the obligations described in this agreement.')]
  }
}

export function defaultMilestones(value: number, advancePercent: number, deadline: string): Milestone[] {
  if (!value) return []
  const advance = Math.round((value * advancePercent) / 100)
  const today = new Date().toISOString().slice(0, 10)
  const list: Milestone[] = []
  if (advance > 0) list.push({ id: randomHex(4), title: `Advance (${advancePercent}%)`, amount: advance, dueDate: today, status: 'pending' })
  list.push({ id: randomHex(4), title: advance > 0 ? 'Balance on delivery' : 'Full payment on delivery', amount: value - advance, dueDate: deadline || today, status: 'pending' })
  return list
}

export const COOL_OFF_CLAUSE: Clause = {
  id: 'cool-off',
  title: '48-Hour Cool-Off Window',
  body: 'Either party may cancel this agreement without penalty by written notice within 48 hours of final execution, provided no work has commenced and any advance received is refunded in full within 3 business days.',
}

/* ---------------- IT Act, 2000 — First Schedule statutory guardrail ---------------- */

export interface StatutoryHit {
  instrument: string
  reference: string
  matched: string
}

const EXCLUDED_INSTRUMENTS: { instrument: string; reference: string; pattern: RegExp }[] = [
  {
    instrument: 'Negotiable Instrument (Promissory Note / Bill of Exchange)',
    reference: 'IT Act 2000, First Schedule, Entry 1 — Negotiable Instruments Act, 1881 (other than cheques)',
    pattern: /\b(promissory\s+note|bill\s+of\s+exchange|negotiable\s+instrument|pay\s+to\s+(the\s+)?bearer|payable\s+on\s+demand)\b/i,
  },
  {
    instrument: 'Power of Attorney',
    reference: 'IT Act 2000, First Schedule, Entry 2 — Section 1A, Powers-of-Attorney Act, 1882',
    pattern: /\b(power\s+of\s+attorney|\bPoA\b|attorney\s+holder|general\s+power|special\s+power)\b/i,
  },
  {
    instrument: 'Trust Deed',
    reference: 'IT Act 2000, First Schedule, Entry 3 — Section 3, Indian Trusts Act, 1882',
    pattern: /\b(trust\s+deed|deed\s+of\s+trust|create\s+a\s+trust|settlor|trustee\s+shall)\b/i,
  },
  {
    instrument: 'Will / Testamentary Disposition',
    reference: 'IT Act 2000, First Schedule, Entry 4 — Section 2(h), Indian Succession Act, 1925',
    pattern: /\b(last\s+will|my\s+will|testament(ary)?|bequeath|codicil|executor\s+of\s+(my|the)\s+estate|after\s+my\s+death)\b/i,
  },
  {
    instrument: 'Sale / Conveyance of Immovable Property',
    reference: 'IT Act 2000, First Schedule, Entry 5 — contract for sale or conveyance of immovable property',
    pattern: /\b(sale\s+deed|conveyance(\s+deed)?|transfer\s+of\s+(title|ownership)|sell(ing)?\s+(my|the|our)\s+(flat|house|land|plot|apartment|property|shop)|agreement\s+(for|to)\s+sell|registry\s+of\s+(the\s+)?(flat|land|plot))\b/i,
  },
]

export function scanStatutory(text: string): StatutoryHit[] {
  const hits: StatutoryHit[] = []
  for (const rule of EXCLUDED_INSTRUMENTS) {
    const m = text.match(rule.pattern)
    if (m) hits.push({ instrument: rule.instrument, reference: rule.reference, matched: m[0] })
  }
  return hits
}

/* ---------------- Fairness & red-flag auditor ---------------- */

export interface FairnessFinding {
  id: string
  severity: 'high' | 'medium' | 'low'
  title: string
  detail: string
  fix: Clause
}

export function runFairnessScan(input: {
  template: TemplateId
  deliverables: string
  clauses: Clause[]
  deadline: string
  value: number
}): { score: number; findings: FairnessFinding[] } {
  const text = input.clauses.map((c) => `${c.title} ${c.body}`).join(' ').toLowerCase()
  const findings: FairnessFinding[] = []
  const has = (re: RegExp) => re.test(text)

  if (!has(/refund|cancell?ation|return of (the )?advance/)) {
    findings.push({
      id: 'refund',
      severity: 'high',
      title: 'No refund or cancellation policy',
      detail: 'If the deal falls through, neither party knows what happens to money already paid.',
      fix: clause('Refund & Cancellation', 'If Party A fails to deliver by the deadline, Party B is entitled to a full refund of the advance within 7 days. If Party B cancels after work has commenced, Party A may retain a fee proportionate to the work completed.'),
    })
  }
  if (input.value > 0 && !has(/late (payment|fee)|interest|penalt/)) {
    findings.push({
      id: 'late-payment',
      severity: 'medium',
      title: 'Missing late-payment consequence',
      detail: 'There is no incentive to pay on time, which is the most common cause of informal-deal disputes.',
      fix: clause('Late Payment', 'Any amount unpaid 7 days after its due date shall attract simple interest at 1.5% per month until paid, and Party A may pause further work until dues are cleared.'),
    })
  }
  const vague = /\b(etc\.?|and so on|anything|whatever|as needed|as required|misc|stuff|things)\b/i
  if (input.deliverables.trim().length < 25 || vague.test(input.deliverables)) {
    findings.push({
      id: 'scope',
      severity: 'high',
      title: 'Vague deliverable scope',
      detail: 'The deliverables are short or contain open-ended words like "etc." or "as needed", inviting scope creep.',
      fix: clause('Acceptance & Revisions', 'The deliverables are limited to those expressly listed in this agreement. Party B shall review each deliverable within 3 days; up to 2 rounds of revisions are included. Additional work requires a written amendment.'),
    })
  }
  const oneSidedA = /party a (shall not|will not) be (held )?liable/.test(text)
  const oneSidedB = /party b (shall not|will not) be (held )?liable/.test(text)
  if ((oneSidedA !== oneSidedB) || !has(/liabil/)) {
    findings.push({
      id: 'liability',
      severity: oneSidedA !== oneSidedB ? 'high' : 'low',
      title: oneSidedA !== oneSidedB ? 'One-sided liability' : 'No liability cap',
      detail: oneSidedA !== oneSidedB
        ? 'Only one party is shielded from liability. Courts may treat this as unconscionable.'
        : 'Neither party knows the maximum they could owe if something goes wrong.',
      fix: clause('Mutual Limitation of Liability', "Each party's total liability under this agreement is limited to the total contract value, except in cases of fraud, wilful misconduct or gross negligence."),
    })
  }
  if (!has(/arbitrat|jurisdiction|dispute|mediat/)) {
    findings.push({
      id: 'dispute',
      severity: 'medium',
      title: 'No dispute-resolution mechanism',
      detail: 'Without an agreed forum, a disagreement may go straight to expensive litigation.',
      fix: clause('Dispute Resolution', 'The parties shall first attempt to resolve any dispute amicably within 15 days of written notice. Failing that, the dispute shall be referred to online mediation, and thereafter to the courts having jurisdiction where Party A resides.'),
    })
  }
  if (!input.deadline) {
    findings.push({
      id: 'deadline',
      severity: 'medium',
      title: 'No deadline set',
      detail: 'Obligations without a date cannot be enforced as "late".',
      fix: clause('Timelines', 'All deliverables and payments shall be completed by the dates in the milestone schedule. Time is of the essence.'),
    })
  }

  const weights = { high: 18, medium: 10, low: 5 }
  const score = Math.max(0, 100 - findings.reduce((s, f) => s + weights[f.severity], 0))
  return { score, findings }
}

/* ---------------- WhatsApp chat parser ---------------- */

export interface ParsedDeal {
  partyA?: string
  partyB?: string
  value?: number
  advancePercent?: number
  deliverables?: string
  deadline?: string
  template: TemplateId
  title: string
  confidence: string[]
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

function nextWeekday(name: string): string {
  const target = WEEKDAYS.indexOf(name.toLowerCase())
  const d = new Date()
  const diff = ((target - d.getDay() + 7) % 7) || 7
  d.setDate(d.getDate() + diff)
  return d.toISOString().slice(0, 10)
}

function parseAmount(raw: string): number {
  const m = raw.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k|thousand|lakh|lac|l)?/i)
  if (!m) return 0
  let n = parseFloat(m[1])
  const unit = m[2]?.toLowerCase()
  if (unit === 'k' || unit === 'thousand') n *= 1000
  if (unit === 'lakh' || unit === 'lac' || unit === 'l') n *= 100000
  return Math.round(n)
}

export function parseWhatsAppChat(chat: string): ParsedDeal {
  const confidence: string[] = []
  const lower = chat.toLowerCase()

  const senderRe = /^(?:\[?[\d/.,\s:apm-]+\]?\s*[-–]?\s*)?([A-Z][A-Za-z.]+(?:\s[A-Z][A-Za-z.]+)?):\s/gm
  const senders: string[] = []
  for (const m of chat.matchAll(senderRe)) {
    const name = m[1].trim()
    if (!senders.includes(name) && !/^(https?|note|bro|re)$/i.test(name)) senders.push(name)
  }

  const amountMatch =
    chat.match(/(?:₹|rs\.?|inr|rupees)\s*([\d,]+(?:\.\d+)?\s*(?:k|thousand|lakh|lac)?)/i) ??
    chat.match(/([\d,]+(?:\.\d+)?\s*(?:k|thousand|lakh|lac)?)\s*(?:₹|rs\.?|inr|rupees|\/-)/i)
  const value = amountMatch ? parseAmount(amountMatch[1]) : undefined
  if (value) confidence.push(`Deal value detected: ₹${value.toLocaleString('en-IN')}`)

  const advMatch = chat.match(/(\d{1,3})\s*%\s*(?:advance|upfront|token|deposit|now)/i) ?? chat.match(/(?:advance|upfront)\s*(?:of\s*)?(\d{1,3})\s*%/i)
  let advancePercent = advMatch ? Math.min(100, parseInt(advMatch[1], 10)) : undefined
  if (!advancePercent && /\bhalf\b.*\b(advance|upfront|now)\b/i.test(chat)) advancePercent = 50
  if (advancePercent) confidence.push(`Advance detected: ${advancePercent}%`)

  const workMatch = chat.match(
    /\b(?:i'?ll|i\s+will|will|can|to)\s+((?:design|build|develop|make|create|write|shoot|edit|paint|cater|deliver|repair|fix|code|translate|record|photograph|setup|set up|lend|rent)\s+[^.,!?\n]{3,80}?)(?=\s+for\b|\s+by\b|\s+in\b|[.,!?\n]|$)/i,
  )
  const deliverables = workMatch ? workMatch[1].replace(/\byour\b/i, 'the').replace(/^\w/, (c) => c.toUpperCase()) : undefined
  if (deliverables) confidence.push(`Deliverable detected: "${deliverables}"`)

  let deadline: string | undefined
  const dayMatch = lower.match(/\b(?:by|before|on|till|until)\s+(?:this\s+|next\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/)
  const inDays = lower.match(/\b(?:in|within)\s+(\d{1,3})\s+(day|days|week|weeks)\b/)
  const isoDate = chat.match(/\b(20\d{2}-\d{2}-\d{2})\b/)
  const dmy = chat.match(/\bby\s+(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?\b/i)
  if (dayMatch) deadline = nextWeekday(dayMatch[1])
  else if (inDays) {
    const d = new Date()
    d.setDate(d.getDate() + parseInt(inDays[1], 10) * (inDays[2].startsWith('week') ? 7 : 1))
    deadline = d.toISOString().slice(0, 10)
  } else if (/\btomorrow\b/.test(lower)) {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    deadline = d.toISOString().slice(0, 10)
  } else if (isoDate) deadline = isoDate[1]
  else if (dmy) {
    const year = dmy[3] ? (dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3]) : String(new Date().getFullYear())
    deadline = `${year}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`
  }
  if (deadline) confidence.push(`Deadline resolved: ${deadline}`)

  let template: TemplateId = 'freelance'
  if (/\b(rent|deposit|tenant|landlord|room|pg|lease)\b/.test(lower)) template = 'rental'
  else if (/\b(loan|lend|borrow|udhar|repay|return the money)\b/.test(lower)) template = 'loan'
  else if (/\b(event|wedding|sponsor|catering|decor|dj|venue)\b/.test(lower)) template = 'event'
  confidence.push(`Template inferred: ${templateById(template).name}`)

  if (senders.length) confidence.push(`Parties detected from chat: ${senders.slice(0, 2).join(' & ')}`)

  const title = deliverables
    ? `${templateById(template).name} — ${deliverables.slice(0, 48)}`
    : `${templateById(template).name} Agreement`

  return { partyA: senders[0], partyB: senders[1], value, advancePercent, deliverables, deadline, template, title, confidence }
}

/* ---------------- Bilingual plain-language summary ---------------- */

export function plainSummary(
  lang: Language,
  c: { partyA: string; partyB: string; value: number; advancePercent: number; deliverables: string; deadline: string; coolOff: boolean },
): string[] {
  const amt = `₹${(c.value || 0).toLocaleString('en-IN')}`
  const adv = `₹${Math.round(((c.value || 0) * c.advancePercent) / 100).toLocaleString('en-IN')}`
  const a = c.partyA || 'Party A'
  const b = c.partyB || 'Party B'
  const work = c.deliverables || '—'
  const date = c.deadline || '—'
  if (lang === 'hi') {
    return [
      `${a}, ${b} के लिए यह काम करेंगे: "${work}"।`,
      `कुल राशि ${amt} है; ${c.advancePercent}% (${adv}) अग्रिम भुगतान होगा।`,
      `काम ${date} तक पूरा होना चाहिए।`,
      c.coolOff ? 'दोनों पक्ष 48 घंटे के भीतर बिना जुर्माने के अनुबंध रद्द कर सकते हैं।' : 'हस्ताक्षर के बाद अनुबंध तुरंत लागू होगा।',
      'हस्ताक्षर बायोमेट्रिक और डिजिटल कुंजी से सुरक्षित हैं — किसी भी बदलाव का पता चल जाएगा।',
    ]
  }
  if (lang === 'mr') {
    return [
      `${a}, ${b} साठी हे काम करतील: "${work}"।`,
      `एकूण रक्कम ${amt} आहे; ${c.advancePercent}% (${adv}) आगाऊ दिले जातील।`,
      `काम ${date} पर्यंत पूर्ण झाले पाहिजे।`,
      c.coolOff ? 'दोन्ही पक्ष 48 तासांच्या आत दंडाशिवाय करार रद्द करू शकतात।' : 'स्वाक्षरीनंतर करार लगेच लागू होईल।',
      'स्वाक्षऱ्या बायोमेट्रिक आणि डिजिटल कीने सुरक्षित आहेत — कोणताही बदल लगेच ओळखला जाईल।',
    ]
  }
  return [
    `${a} will do this for ${b}: "${work}".`,
    `Total amount is ${amt}; ${c.advancePercent}% (${adv}) is paid upfront.`,
    `The work must be finished by ${date}.`,
    c.coolOff ? 'Either side can cancel without penalty within 48 hours of signing.' : 'The agreement is binding as soon as both parties sign.',
    'Signatures are sealed with biometrics and digital keys — any later edit is instantly detectable.',
  ]
}

export function formatINR(n: number): string {
  return `₹${(n || 0).toLocaleString('en-IN')}`
}
