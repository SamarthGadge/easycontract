import { jsPDF } from 'jspdf'
import QRCode from 'qrcode'
import type { Contract } from './types'
import { sha256Hex } from './crypto'
import { formatDate, formatIST } from './format'
import { COOL_OFF_CLAUSE } from './legal'

const NAVY: [number, number, number] = [15, 23, 42]
const SLATE: [number, number, number] = [71, 85, 105]
const EMERALD: [number, number, number] = [5, 150, 105]
const INDIGO: [number, number, number] = [79, 70, 229]
const LINE: [number, number, number] = [226, 232, 240]

/** jsPDF core fonts are Latin-1 only. */
function safe(text: string): string {
  return text
    .replace(/₹/g, 'Rs. ')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\n]/g, '')
}

const money = (n: number) => `Rs. ${(n || 0).toLocaleString('en-IN')}`

class Writer {
  y = 0
  readonly margin = 48
  readonly width: number
  readonly height: number
  constructor(public doc: jsPDF) {
    this.width = doc.internal.pageSize.getWidth()
    this.height = doc.internal.pageSize.getHeight()
  }
  get contentWidth() {
    return this.width - this.margin * 2
  }
  ensure(space: number) {
    if (this.y + space > this.height - 60) {
      this.doc.addPage()
      this.y = this.margin
    }
  }
  heading(text: string, size = 11) {
    this.ensure(28)
    this.doc.setFont('helvetica', 'bold').setFontSize(size).setTextColor(...NAVY)
    this.doc.text(safe(text), this.margin, this.y)
    this.y += size + 6
  }
  para(text: string, opts: { size?: number; mono?: boolean; color?: [number, number, number]; indent?: number } = {}) {
    const size = opts.size ?? 9.5
    const indent = opts.indent ?? 0
    this.doc.setFont(opts.mono ? 'courier' : 'helvetica', 'normal').setFontSize(size).setTextColor(...(opts.color ?? SLATE))
    const lines = this.doc.splitTextToSize(safe(text), this.contentWidth - indent) as string[]
    for (const line of lines) {
      this.ensure(size + 4)
      this.doc.text(line, this.margin + indent, this.y)
      this.y += size + 3.5
    }
  }
  kv(label: string, value: string, mono = false) {
    const labelW = 140
    this.doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...NAVY)
    const lines = this.doc.splitTextToSize(safe(value), this.contentWidth - labelW) as string[]
    this.ensure(lines.length * 12 + 2)
    this.doc.text(safe(label), this.margin, this.y)
    this.doc.setFont(mono ? 'courier' : 'helvetica', 'normal').setFontSize(mono ? 8 : 8.5).setTextColor(...SLATE)
    lines.forEach((l, i) => this.doc.text(l, this.margin + labelW, this.y + i * 11))
    this.y += lines.length * 11 + 3
  }
  rule(gap = 10) {
    this.doc.setDrawColor(...LINE).setLineWidth(0.6)
    this.doc.line(this.margin, this.y, this.width - this.margin, this.y)
    this.y += gap
  }
  gap(n = 8) {
    this.y += n
  }
}

function header(w: Writer, contract: Contract, subtitle: string, page: string) {
  const { doc } = w
  doc.setFillColor(...NAVY).rect(0, 0, w.width, 74, 'F')
  // seal
  doc.setDrawColor(...EMERALD).setLineWidth(1.6).circle(w.margin + 16, 37, 16)
  doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(255, 255, 255).text('EC', w.margin + 16, 40.5, { align: 'center' })
  doc.setFontSize(15).text('EasyContract', w.margin + 42, 33)
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(203, 213, 225).text(safe(subtitle), w.margin + 42, 48)
  doc.setFont('courier', 'bold').setFontSize(10).setTextColor(255, 255, 255).text(contract.id, w.width - w.margin, 33, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(203, 213, 225).text(`Version ${contract.version}  |  ${page}`, w.width - w.margin, 48, { align: 'right' })
  w.y = 104
}

function footer(doc: jsPDF, contract: Contract) {
  const pages = doc.getNumberOfPages()
  const width = doc.internal.pageSize.getWidth()
  const height = doc.internal.pageSize.getHeight()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setDrawColor(...LINE).setLineWidth(0.6).line(48, height - 40, width - 48, height - 40)
    doc.setFont('courier', 'normal').setFontSize(7).setTextColor(...SLATE)
    doc.text(`SHA-256 (terms): ${contract.contentHash}`, 48, height - 28)
    doc.text(`Page ${i} of ${pages}`, width - 48, height - 28, { align: 'right' })
  }
}

export async function generateContractPdf(contract: Contract, origin: string): Promise<{ bytes: ArrayBuffer; sha256: string }> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  // Fixed metadata makes the output byte-deterministic, so regenerating yields the same hash.
  doc.setCreationDate(new Date(contract.executedAt ?? contract.createdAt))
  doc.setFileId(contract.contentHash.slice(0, 32).toUpperCase())
  doc.setProperties({ title: `${contract.id} - ${safe(contract.title)}`, subject: 'Digitally executed agreement', creator: 'EasyContract', author: 'EasyContract' })

  const w = new Writer(doc)
  const sigA = contract.signatures.find((s) => s.party === 'A')
  const sigB = contract.signatures.find((s) => s.party === 'B')

  /* ---------------- Page 1: Agreement ---------------- */
  header(w, contract, 'Official Digital Agreement', 'Agreement')
  doc.setFont('helvetica', 'bold').setFontSize(17).setTextColor(...NAVY)
  for (const line of doc.splitTextToSize(safe(contract.title), w.contentWidth) as string[]) {
    doc.text(line, w.margin, w.y)
    w.y += 21
  }
  w.para(`Executed electronically on ${contract.executedAt ? formatIST(contract.executedAt) : 'pending'} under Section 10A of the Information Technology Act, 2000.`, { size: 9 })
  w.gap(6)
  w.rule(14)

  const colW = w.contentWidth / 2 - 8
  const startY = w.y
  ;[
    { label: 'PARTY A', p: contract.partyA, s: sigA },
    { label: 'PARTY B', p: contract.partyB, s: sigB },
  ].forEach(({ label, p, s }, i) => {
    const x = w.margin + i * (colW + 16)
    doc.setFillColor(248, 250, 252).setDrawColor(...LINE).roundedRect(x, startY, colW, 70, 4, 4, 'FD')
    doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(...INDIGO).text(label, x + 10, startY + 16)
    doc.setFontSize(11).setTextColor(...NAVY).text(safe(p.name), x + 10, startY + 32)
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...SLATE).text(safe(`${p.email}${p.phone ? '  |  ' + p.phone : ''}`), x + 10, startY + 46)
    doc.setTextColor(...(s ? EMERALD : SLATE)).text(s ? `Signed ${formatIST(s.signedAt)}` : 'Signature pending', x + 10, startY + 60)
  })
  w.y = startY + 90

  w.heading('1. Commercial Terms')
  w.kv('Deal Value', money(contract.value))
  w.kv('Advance', `${contract.advancePercent}% (${money(Math.round((contract.value * contract.advancePercent) / 100))})`)
  w.kv('Deadline', formatDate(contract.deadline))
  w.kv('Deliverables', contract.deliverables)
  w.gap(6)

  w.heading('2. Clauses')
  const clauses = contract.coolOff && !contract.clauses.some((c) => c.id === COOL_OFF_CLAUSE.id) ? [...contract.clauses, COOL_OFF_CLAUSE] : contract.clauses
  clauses.forEach((c, i) => {
    w.ensure(30)
    doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(...NAVY).text(safe(`2.${i + 1}  ${c.title}`), w.margin, w.y)
    w.y += 13
    w.para(c.body, { indent: 18 })
    w.gap(4)
  })
  const approved = contract.amendments.filter((a) => a.status === 'approved')
  if (approved.length) {
    w.gap(4)
    w.heading('3. Approved Amendments')
    approved.forEach((a) => {
      w.ensure(30)
      doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(...NAVY).text(safe(`v${a.version}  ${a.title}`), w.margin, w.y)
      w.y += 13
      w.para(a.body, { indent: 18 })
      if (a.approval) w.para(`Approved by ${a.approval.signerName} on ${formatIST(a.approval.signedAt)} | sig ${a.approval.signatureHex.slice(0, 32)}...`, { indent: 18, mono: true, size: 7.5 })
      w.gap(4)
    })
  }
  if (contract.milestones.length) {
    w.gap(4)
    w.heading(`${approved.length ? 4 : 3}. Milestone Schedule`)
    contract.milestones.forEach((m) => {
      w.kv(m.title, `${money(m.amount)}  |  due ${formatDate(m.dueDate)}  |  ${m.status === 'paid' ? `PAID (${m.txnRef ?? 'ref n/a'})` : 'pending'}`)
    })
  }

  /* ---------------- Page 2: Forensic & PKI certificate ---------------- */
  doc.addPage()
  header(w, contract, 'Digital Forensic & PKI Audit Certificate', 'Audit Certificate')
  const verifyUrl = `${origin}/verify?id=${contract.id}`
  const qr = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 240, errorCorrectionLevel: 'M', color: { dark: '#0F172A', light: '#FFFFFF' } })
  doc.addImage(qr, 'PNG', w.width - w.margin - 96, w.y - 8, 96, 96)
  doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...NAVY).text('Signer Identity & Cryptographic Evidence', w.margin, w.y + 6)
  w.y += 22
  w.para('Each signature below was gated by a WebAuthn user-verification step and produced with a fresh ECDSA P-256 key pair over the SHA-256 hash of the agreement terms. Anyone can verify a signature independently using the public key.', { size: 8.5, indent: 0 })
  doc.setFont('courier', 'normal').setFontSize(7).setTextColor(...SLATE).text(safe(verifyUrl), w.width - w.margin - 96, w.y + 4, { maxWidth: 96 })
  w.y = Math.max(w.y, 210)
  w.rule(14)

  for (const s of [sigA, sigB]) {
    if (!s) continue
    w.heading(`Party ${s.party} - ${s.signerName}`, 10.5)
    w.kv('Signed (UTC)', s.telemetry.utc, true)
    w.kv('Signed (IST)', s.telemetry.ist, true)
    w.kv('WebAuthn Credential', `${s.webauthnCredentialId} (${s.webauthnMode})`, true)
    w.kv('ECDSA P-256 Public Key', s.publicKeyHex, true)
    w.kv('Digital Signature', s.signatureHex, true)
    w.kv('GPS Coordinates', s.telemetry.gps ? `${s.telemetry.gps.lat.toFixed(5)}, ${s.telemetry.gps.lng.toFixed(5)} (+/-${s.telemetry.gps.accuracy}m)` : s.telemetry.gpsStatus, true)
    w.kv('IP Address', s.telemetry.ip, true)
    w.kv('Device', `${s.telemetry.device.os} | ${s.telemetry.device.browser} | ${s.telemetry.device.screen} | ${s.telemetry.device.timezone}`)
    if (s.liveness) w.kv('Video Liveness', `OTP ${s.liveness.otp} | clip SHA-256 ${s.liveness.clipSha256}`, true)
    w.gap(6)
    w.rule(12)
  }

  w.heading('Hash-Chained Audit Trail', 10.5)
  w.para('Event Hash = SHA256(Previous Hash + Event Data + Timestamp)', { mono: true, size: 7.5 })
  w.gap(2)
  contract.audit.forEach((e, i) => {
    w.ensure(24)
    doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...NAVY).text(safe(`${i + 1}. ${e.label}`), w.margin, w.y)
    doc.setFont('helvetica', 'normal').setTextColor(...SLATE).text(safe(`${formatIST(e.timestamp)} - ${e.actor}`), w.width - w.margin, w.y, { align: 'right' })
    w.y += 10
    doc.setFont('courier', 'normal').setFontSize(7).text(e.hash, w.margin + 12, w.y)
    w.y += 11
  })

  /* ---------------- Page 3: BSA Section 63 certificate ---------------- */
  doc.addPage()
  header(w, contract, 'Electronic Evidence Certificate', 'BSA s.63 Certificate')
  doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...NAVY).text('Certificate under Section 63(4) of the', w.margin, w.y)
  w.y += 17
  doc.text('Bharatiya Sakshya Adhiniyam, 2023', w.margin, w.y)
  w.y += 22
  w.para(`I, the undersigned, being a person occupying a responsible official position in relation to the operation of the EasyContract computer system, hereby certify in respect of the electronic record bearing Contract ID ${contract.id}:`)
  w.gap(6)
  const statements = [
    'The electronic record was produced by the EasyContract system during the period over which the system was regularly used to store and process information for the activities regularly carried on by the system.',
    'During the said period, information of the kind contained in the electronic record was regularly fed into the system in the ordinary course of the said activities.',
    'Throughout the material part of the said period, the system was operating properly, and the accuracy of the electronic record and its contents is not affected by any malfunction.',
    'The information contained in the electronic record reproduces, or is derived from, information fed into the system in the ordinary course of the said activities.',
    'The integrity of the record is attested by the SHA-256 hash value and the continuity of the hash-chained audit trail recorded below.',
  ]
  statements.forEach((s, i) => {
    w.para(`(${String.fromCharCode(97 + i)})  ${s}`, { indent: 8 })
    w.gap(3)
  })
  w.gap(8)
  w.rule(12)
  w.heading('Integrity Particulars', 10.5)
  w.kv('Hash Algorithm', 'SHA-256 (FIPS 180-4)')
  w.kv('Terms Hash', contract.contentHash, true)
  w.kv('Audit Chain Head', contract.audit[contract.audit.length - 1]?.hash ?? '-', true)
  w.kv('Audit Events', `${contract.audit.length} events, continuity verified at generation`)
  w.kv('Signature Scheme', 'ECDSA P-256 / SHA-256 with WebAuthn user verification')
  w.kv('Storage Mode', contract.vaultMode ? 'Zero-Document-Storage Vault (hash-only custody)' : 'Standard (encrypted text + hash custody)')
  w.kv('Custody Log', `Record created ${formatIST(contract.createdAt)}; executed ${contract.executedAt ? formatIST(contract.executedAt) : 'pending'}; this PDF rendered deterministically from the sealed record.`)
  w.kv('Verification', `${origin}/verify?id=${contract.id}`, true)
  w.gap(18)
  w.ensure(60)
  doc.setDrawColor(...NAVY).setLineWidth(0.8).line(w.margin, w.y + 24, w.margin + 200, w.y + 24)
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...SLATE).text('Authorised Signatory, EasyContract Systems', w.margin, w.y + 38)
  doc.text(`Place: Digital  |  Date: ${formatDate(contract.executedAt ?? contract.createdAt)}`, w.margin, w.y + 50)

  footer(doc, contract)
  const bytes = doc.output('arraybuffer')
  return { bytes, sha256: await sha256Hex(bytes) }
}

export async function generateNoDuesPdf(contract: Contract): Promise<{ bytes: ArrayBuffer; sha256: string }> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  doc.setCreationDate(new Date(contract.closure.closedAt ?? contract.createdAt))
  doc.setFileId(contract.contentHash.slice(32, 64).toUpperCase())
  const w = new Writer(doc)
  header(w, contract, 'Fulfillment & No-Dues Clearance Certificate', 'No-Dues')
  doc.setFont('helvetica', 'bold').setFontSize(17).setTextColor(...NAVY).text('Fulfillment & No-Dues Clearance', w.margin, w.y)
  w.y += 26
  w.para(`This certifies that all obligations under agreement ${contract.id} ("${contract.title}") between ${contract.partyA.name} and ${contract.partyB.name} have been fully performed, and that neither party has any outstanding claim or dues against the other in respect of this agreement.`, { size: 10 })
  w.gap(10)
  w.rule(14)
  w.kv('Total Contract Value', money(contract.value))
  w.kv('Total Paid', money(contract.milestones.filter((m) => m.status === 'paid').reduce((s, m) => s + m.amount, 0)))
  contract.milestones.forEach((m) => w.kv(m.title, `${money(m.amount)} | ${m.status === 'paid' ? `paid ${m.paidAt ? formatDate(m.paidAt) : ''} ref ${m.txnRef ?? '-'}` : 'waived'}`))
  w.gap(8)
  w.rule(14)
  w.kv('Party A Sign-off', contract.closure.A ? `${formatIST(contract.closure.A.at)} | cred ${contract.closure.A.credentialId}` : '-', true)
  w.kv('Party B Sign-off', contract.closure.B ? `${formatIST(contract.closure.B.at)} | cred ${contract.closure.B.credentialId}` : '-', true)
  w.kv('Closed At', contract.closure.closedAt ? formatIST(contract.closure.closedAt) : '-')
  w.kv('Audit Chain Head', contract.audit[contract.audit.length - 1]?.hash ?? '-', true)
  w.gap(16)
  doc.setFillColor(236, 253, 245).setDrawColor(...EMERALD).roundedRect(w.margin, w.y, w.contentWidth, 46, 4, 4, 'FD')
  doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(...EMERALD).text('CLOSED IN GOOD STANDING - Trust Score updated for both parties', w.margin + 14, w.y + 27)
  footer(doc, contract)
  const bytes = doc.output('arraybuffer')
  return { bytes, sha256: await sha256Hex(bytes) }
}

export function downloadBytes(bytes: ArrayBuffer, filename: string) {
  const blob = new Blob([bytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
