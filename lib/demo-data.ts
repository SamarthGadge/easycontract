import type { Contract, ForensicTelemetry, PartyRole, Profile, SignatureRecord } from './types'
import {
  appendAuditEvent,
  computeContentHash,
  exportPublicKeyHex,
  generateSigningKeyPair,
  randomHex,
  signHash,
} from './crypto'
import { COOL_OFF_CLAUSE, defaultClauses } from './legal'
import { formatIST } from './format'

export const DEMO_PROFILE: Omit<Profile, 'createdAt'> = {
  name: 'Aarav Mehta',
  email: 'aarav@easycontract.demo',
  phone: '+91 98200 41873',
  idType: 'PAN',
  idLast4: '7F2K',
  emailVerified: true,
  phoneVerified: true,
}

const PRIYA = { name: 'Priya Sharma', email: 'priya@studiokite.in', phone: '+91 99876 22310' }
const ROHAN = { name: 'Rohan Kulkarni', email: 'rohan.k@gmail.com', phone: '+91 90110 55821' }

function demoTelemetry(at: Date, lat: number, lng: number, ip: string, os: string, browser: string): ForensicTelemetry {
  return {
    gps: { lat, lng, accuracy: 14 },
    gpsStatus: 'Captured (demo seed)',
    ip,
    ipSource: 'fallback',
    device: {
      userAgent: `Mozilla/5.0 (${os}) ${browser}`,
      os,
      browser,
      screen: os.includes('Android') ? '412x915 @2.6x' : '1512x982 @2x',
      timezone: 'Asia/Kolkata',
      language: 'en-IN',
    },
    utc: at.toISOString(),
    ist: formatIST(at),
  }
}

async function seedSignature(
  party: PartyRole,
  signerName: string,
  hash: string,
  telemetry: ForensicTelemetry,
): Promise<SignatureRecord> {
  const keys = await generateSigningKeyPair()
  return {
    party,
    signerName,
    signedAt: telemetry.utc,
    webauthnCredentialId: randomHex(16),
    webauthnMode: 'simulated',
    publicKeyHex: await exportPublicKeyHex(keys.publicKey),
    signatureHex: await signHash(keys.privateKey, hash),
    signedHash: hash,
    telemetry,
  }
}

function daysAgo(n: number, hour = 11) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(hour, 12, 0, 0)
  return d
}

function isoDay(offset: number) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

export async function buildDemoContracts(): Promise<Contract[]> {
  /* ---------- EC-2026-8492: executed freelance agreement ---------- */
  const base8492: Contract = {
    id: 'EC-2026-8492',
    title: 'Freelance Web Development & Milestone Agreement',
    template: 'freelance',
    partyA: { name: DEMO_PROFILE.name, email: DEMO_PROFILE.email, phone: DEMO_PROFILE.phone },
    partyB: PRIYA,
    ownerEmail: DEMO_PROFILE.email,
    value: 85000,
    advancePercent: 30,
    deliverables:
      'Responsive 6-page marketing website (Home, About, Services, Portfolio, Blog, Contact) built in Next.js with CMS integration, deployed to Vercel, plus 2 rounds of revisions.',
    deadline: isoDay(21),
    clauses: [
      ...defaultClauses('freelance'),
      { id: 'refund', title: 'Refund & Cancellation', body: 'If Party A fails to deliver by the deadline, Party B is entitled to a full refund of the advance within 7 days. If Party B cancels after work has commenced, Party A may retain a fee proportionate to the work completed.' },
      { id: 'late', title: 'Late Payment', body: 'Any amount unpaid 7 days after its due date shall attract simple interest at 1.5% per month until paid, and Party A may pause further work until dues are cleared.' },
      { id: 'liab', title: 'Mutual Limitation of Liability', body: "Each party's total liability under this agreement is limited to the total contract value, except in cases of fraud, wilful misconduct or gross negligence." },
      { id: 'dispute', title: 'Dispute Resolution', body: 'The parties shall first attempt to resolve any dispute amicably within 15 days of written notice. Failing that, the dispute shall be referred to online mediation, and thereafter to the courts at Pune, Maharashtra.' },
      COOL_OFF_CLAUSE,
    ],
    milestones: [
      { id: 'm1', title: 'Advance (30%)', amount: 25500, dueDate: isoDay(-6), status: 'paid', txnRef: 'UPI/432981776210', paidAt: daysAgo(6, 13).toISOString() },
      { id: 'm2', title: 'Design sign-off', amount: 25500, dueDate: isoDay(7), status: 'pending' },
      { id: 'm3', title: 'Launch & handover', amount: 34000, dueDate: isoDay(21), status: 'pending' },
    ],
    coolOff: true,
    vaultMode: false,
    language: 'en',
    fairness: { score: 95, scannedAt: daysAgo(7, 10).toISOString(), findings: [] },
    contentHash: '',
    version: 1,
    status: 'executed',
    signatures: [],
    audit: [],
    amendments: [],
    disputes: [],
    pdfRecords: [],
    closure: {},
    createdAt: daysAgo(7, 10).toISOString(),
  }
  base8492.contentHash = await computeContentHash(base8492)
  const sigA = await seedSignature('A', DEMO_PROFILE.name, base8492.contentHash, demoTelemetry(daysAgo(7, 11), 18.5204, 73.8567, '49.36.112.84', 'Macintosh; Intel Mac OS X 14_5', 'Chrome/131.0'))
  const sigB = await seedSignature('B', PRIYA.name, base8492.contentHash, demoTelemetry(daysAgo(7, 15), 19.076, 72.8777, '103.21.58.193', 'Linux; Android 14; Pixel 8', 'Chrome/131.0 Mobile'))
  base8492.signatures = [sigA, sigB]
  base8492.executedAt = sigB.signedAt
  let audit = await appendAuditEvent([], { type: 'created', label: 'Contract Created', actor: DEMO_PROFILE.name, data: { contentHash: base8492.contentHash } })
  audit = await appendAuditEvent(audit, { type: 'statutory', label: 'IT Act First Schedule Check Passed', actor: 'System', data: { hits: 0 } })
  audit = await appendAuditEvent(audit, { type: 'audited', label: 'AI Fairness Audit (95/100)', actor: 'System', data: { score: 95 } })
  audit = await appendAuditEvent(audit, { type: 'signed', label: 'Party A Signed', actor: sigA.signerName, data: { publicKey: sigA.publicKeyHex, signature: sigA.signatureHex } })
  audit = await appendAuditEvent(audit, { type: 'signed', label: 'Party B Signed', actor: sigB.signerName, data: { publicKey: sigB.publicKeyHex, signature: sigB.signatureHex } })
  audit = await appendAuditEvent(audit, { type: 'payment', label: 'Milestone Paid: Advance (30%)', actor: DEMO_PROFILE.name, data: { txnRef: 'UPI/432981776210' } })
  base8492.audit = audit

  /* ---------- EC-2026-3127: sent to me, awaiting my signature ---------- */
  const base3127: Contract = {
    id: 'EC-2026-3127',
    title: 'Logo & Brand Kit Design',
    template: 'freelance',
    partyA: PRIYA,
    partyB: { name: DEMO_PROFILE.name, email: DEMO_PROFILE.email, phone: DEMO_PROFILE.phone },
    ownerEmail: PRIYA.email,
    value: 8000,
    advancePercent: 50,
    deliverables: 'Primary logo in 3 concepts, final logo in SVG/PNG, colour palette and a 1-page brand guideline PDF.',
    deadline: isoDay(5),
    clauses: defaultClauses('freelance'),
    milestones: [
      { id: 'l1', title: 'Advance (50%)', amount: 4000, dueDate: isoDay(0), status: 'pending' },
      { id: 'l2', title: 'Balance on delivery', amount: 4000, dueDate: isoDay(5), status: 'pending' },
    ],
    coolOff: false,
    vaultMode: true,
    language: 'hi',
    contentHash: '',
    version: 1,
    status: 'partially_signed',
    signatures: [],
    audit: [],
    amendments: [],
    disputes: [],
    pdfRecords: [],
    closure: {},
    createdAt: daysAgo(1, 18).toISOString(),
  }
  base3127.contentHash = await computeContentHash(base3127)
  const sigP = await seedSignature('A', PRIYA.name, base3127.contentHash, demoTelemetry(daysAgo(1, 19), 19.076, 72.8777, '103.21.58.193', 'Linux; Android 14; Pixel 8', 'Chrome/131.0 Mobile'))
  base3127.signatures = [sigP]
  let audit2 = await appendAuditEvent([], { type: 'created', label: 'Contract Created', actor: PRIYA.name, data: { contentHash: base3127.contentHash, vault: true } })
  audit2 = await appendAuditEvent(audit2, { type: 'signed', label: 'Party A Signed', actor: PRIYA.name, data: { publicKey: sigP.publicKeyHex } })
  base3127.audit = audit2

  /* ---------- EC-2026-1054: closed rental with No-Dues ---------- */
  const base1054: Contract = {
    id: 'EC-2026-1054',
    title: 'DSLR Camera Kit Rental & Security Deposit',
    template: 'rental',
    partyA: { name: DEMO_PROFILE.name, email: DEMO_PROFILE.email, phone: DEMO_PROFILE.phone },
    partyB: ROHAN,
    ownerEmail: DEMO_PROFILE.email,
    value: 6000,
    advancePercent: 100,
    deliverables: 'Sony A7 III body, 24-70mm lens, 2 batteries and tripod for 4 days. Refundable deposit of ₹15,000.',
    deadline: isoDay(-20),
    clauses: defaultClauses('rental'),
    milestones: [{ id: 'r1', title: 'Full payment (100%)', amount: 6000, dueDate: isoDay(-24), status: 'paid', txnRef: 'UPI/411208834551', paidAt: daysAgo(24).toISOString() }],
    coolOff: false,
    vaultMode: false,
    language: 'mr',
    fairness: { score: 82, scannedAt: daysAgo(25).toISOString(), findings: ['late-payment'] },
    contentHash: '',
    version: 1,
    status: 'closed',
    signatures: [],
    audit: [],
    amendments: [],
    disputes: [],
    pdfRecords: [],
    closure: {},
    createdAt: daysAgo(25).toISOString(),
  }
  base1054.contentHash = await computeContentHash(base1054)
  const r1 = await seedSignature('A', DEMO_PROFILE.name, base1054.contentHash, demoTelemetry(daysAgo(25, 12), 18.5204, 73.8567, '49.36.112.84', 'Macintosh; Intel Mac OS X 14_5', 'Chrome/131.0'))
  const r2 = await seedSignature('B', ROHAN.name, base1054.contentHash, demoTelemetry(daysAgo(25, 13), 18.5308, 73.8475, '157.32.10.77', 'iPhone; CPU iPhone OS 18_1', 'Safari/18.1 Mobile'))
  base1054.signatures = [r1, r2]
  base1054.executedAt = r2.signedAt
  base1054.closure = {
    A: { at: daysAgo(19).toISOString(), credentialId: randomHex(16) },
    B: { at: daysAgo(19, 14).toISOString(), credentialId: randomHex(16) },
    closedAt: daysAgo(19, 14).toISOString(),
  }
  let audit3 = await appendAuditEvent([], { type: 'created', label: 'Contract Created', actor: DEMO_PROFILE.name, data: { contentHash: base1054.contentHash } })
  audit3 = await appendAuditEvent(audit3, { type: 'signed', label: 'Party A Signed', actor: r1.signerName, data: { publicKey: r1.publicKeyHex } })
  audit3 = await appendAuditEvent(audit3, { type: 'signed', label: 'Party B Signed', actor: r2.signerName, data: { publicKey: r2.publicKeyHex } })
  audit3 = await appendAuditEvent(audit3, { type: 'closed', label: 'No-Dues Certificate Issued', actor: 'Both Parties', data: {} })
  base1054.audit = audit3

  return [base3127, base8492, base1054]
}
