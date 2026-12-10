export type TemplateId = 'freelance' | 'rental' | 'loan' | 'event' | 'custom'
export type Language = 'en' | 'hi' | 'mr'
export type PartyRole = 'A' | 'B'

export type ContractStatus =
  | 'awaiting_signatures'
  | 'partially_signed'
  | 'executed'
  | 'disputed'
  | 'closed'

export interface Profile {
  name: string
  email: string
  phone: string
  idType?: 'PAN' | 'Aadhaar'
  idLast4?: string
  emailVerified: boolean
  phoneVerified: boolean
  createdAt: string
}

export interface Party {
  name: string
  email: string
  phone?: string
}

export interface Clause {
  id: string
  title: string
  body: string
}

export interface Milestone {
  id: string
  title: string
  amount: number
  dueDate: string
  status: 'pending' | 'paid'
  txnRef?: string
  paidAt?: string
}

export interface DeviceFingerprint {
  userAgent: string
  os: string
  browser: string
  screen: string
  timezone: string
  language: string
}

export interface ForensicTelemetry {
  gps: { lat: number; lng: number; accuracy: number } | null
  gpsStatus: string
  ip: string
  ipSource: 'ipify' | 'fallback'
  device: DeviceFingerprint
  utc: string
  ist: string
}

export interface LivenessRecord {
  otp: string
  clipSha256: string
  durationMs: number
  sizeBytes: number
  mimeType: string
}

export interface SignatureRecord {
  party: PartyRole
  signerName: string
  signedAt: string
  webauthnCredentialId: string
  webauthnMode: 'platform' | 'simulated'
  publicKeyHex: string
  signatureHex: string
  signedHash: string
  telemetry: ForensicTelemetry
  liveness?: LivenessRecord
}

export interface AuditEvent {
  id: string
  type: string
  label: string
  actor: string
  data: string
  timestamp: string
  prevHash: string
  hash: string
}

export interface Amendment {
  id: string
  version: number
  title: string
  body: string
  proposedBy: PartyRole
  proposedAt: string
  status: 'pending' | 'approved' | 'rejected'
  approval?: SignatureRecord
}

export interface DisputeNotice {
  id: string
  raisedBy: PartyRole
  category: 'missed_deadline' | 'non_payment' | 'quality' | 'other'
  description: string
  cureDays: number
  raisedAt: string
  status: 'open' | 'resolved'
  resolvedAt?: string
}

export interface PdfRecord {
  version: number
  sha256: string
  generatedAt: string
}

export interface Closure {
  A?: { at: string; credentialId: string }
  B?: { at: string; credentialId: string }
  closedAt?: string
  noDuesSha256?: string
}

export interface FairnessReport {
  score: number
  scannedAt: string
  findings: string[]
}

export interface Contract {
  id: string
  title: string
  template: TemplateId
  partyA: Party
  partyB: Party
  ownerEmail: string
  value: number
  advancePercent: number
  deliverables: string
  deadline: string
  clauses: Clause[]
  milestones: Milestone[]
  coolOff: boolean
  vaultMode: boolean
  language: Language
  sourceChat?: string
  fairness?: FairnessReport
  contentHash: string
  version: number
  status: ContractStatus
  signatures: SignatureRecord[]
  audit: AuditEvent[]
  amendments: Amendment[]
  disputes: DisputeNotice[]
  pdfRecords: PdfRecord[]
  closure: Closure
  createdAt: string
  executedAt?: string
}
