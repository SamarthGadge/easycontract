import type { AuditEvent, Contract } from './types'

export const GENESIS_HASH = '0'.repeat(64)

export function bytesToHex(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.replace(/[^0-9a-f]/gi, '')
  const out = new Uint8Array(new ArrayBuffer(clean.length / 2))
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  return out
}

export async function sha256Hex(input: string | ArrayBuffer | Uint8Array<ArrayBuffer>): Promise<string> {
  const data = typeof input === 'string' ? new TextEncoder().encode(input) : input
  const digest = await crypto.subtle.digest('SHA-256', data)
  return bytesToHex(digest)
}

export function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return bytesToHex(arr)
}

export function randomDigits(length: number): string {
  const arr = new Uint32Array(length)
  crypto.getRandomValues(arr)
  return Array.from(arr, (n) => (n % 10).toString()).join('')
}

/** Deterministic canonical representation of the legally binding terms. */
export function canonicalContract(c: Pick<
  Contract,
  'id' | 'title' | 'template' | 'partyA' | 'partyB' | 'value' | 'advancePercent' | 'deliverables' | 'deadline' | 'clauses' | 'milestones' | 'coolOff'
>): string {
  return JSON.stringify({
    id: c.id,
    title: c.title,
    template: c.template,
    partyA: { name: c.partyA.name, email: c.partyA.email },
    partyB: { name: c.partyB.name, email: c.partyB.email },
    value: c.value,
    advancePercent: c.advancePercent,
    deliverables: c.deliverables,
    deadline: c.deadline,
    coolOff: c.coolOff,
    clauses: c.clauses.map((cl) => ({ title: cl.title, body: cl.body })),
    milestones: c.milestones.map((m) => ({ title: m.title, amount: m.amount, dueDate: m.dueDate })),
  })
}

export async function computeContentHash(c: Parameters<typeof canonicalContract>[0]): Promise<string> {
  return sha256Hex(canonicalContract(c))
}

export async function computeEventHash(prevHash: string, data: string, timestamp: string): Promise<string> {
  return sha256Hex(prevHash + data + timestamp)
}

export async function appendAuditEvent(
  audit: AuditEvent[],
  event: { type: string; label: string; actor: string; data: Record<string, unknown> },
): Promise<AuditEvent[]> {
  const prevHash = audit.length ? audit[audit.length - 1].hash : GENESIS_HASH
  const timestamp = new Date().toISOString()
  const data = JSON.stringify({ type: event.type, ...event.data })
  const hash = await computeEventHash(prevHash, data, timestamp)
  return [
    ...audit,
    { id: randomHex(6), type: event.type, label: event.label, actor: event.actor, data, timestamp, prevHash, hash },
  ]
}

export async function verifyAuditChain(audit: AuditEvent[]): Promise<{ valid: boolean; brokenAt: number | null }> {
  let prev = GENESIS_HASH
  for (let i = 0; i < audit.length; i++) {
    const e = audit[i]
    if (e.prevHash !== prev) return { valid: false, brokenAt: i }
    const expected = await computeEventHash(e.prevHash, e.data, e.timestamp)
    if (expected !== e.hash) return { valid: false, brokenAt: i }
    prev = e.hash
  }
  return { valid: true, brokenAt: null }
}

export async function generateSigningKeyPair(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify'])
}

export async function exportPublicKeyHex(key: CryptoKey): Promise<string> {
  const raw = await crypto.subtle.exportKey('raw', key)
  return bytesToHex(raw)
}

export async function signHash(privateKey: CryptoKey, hash: string): Promise<string> {
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, new TextEncoder().encode(hash))
  return bytesToHex(sig)
}

export async function verifySignature(publicKeyHex: string, signatureHex: string, hash: string): Promise<boolean> {
  try {
    const key = await crypto.subtle.importKey(
      'raw',
      hexToBytes(publicKeyHex),
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    )
    return crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      hexToBytes(signatureHex),
      new TextEncoder().encode(hash),
    )
  } catch {
    return false
  }
}

export function shortHash(hash: string, size = 8): string {
  if (!hash) return '—'
  return `${hash.slice(0, size)}…${hash.slice(-size)}`
}
