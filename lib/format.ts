import type { Contract, ContractStatus, Profile } from './types'

export function formatIST(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d
  return (
    date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }) + ' IST'
  )
}

export function formatDate(d: string): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const STATUS_META: Record<ContractStatus, { label: string; tone: 'verified' | 'warning' | 'pki' | 'danger' | 'muted' }> = {
  awaiting_signatures: { label: 'Awaiting Signatures', tone: 'warning' },
  partially_signed: { label: 'Partially Signed', tone: 'pki' },
  executed: { label: 'Executed', tone: 'verified' },
  disputed: { label: 'Disputed', tone: 'danger' },
  closed: { label: 'No-Dues Closed', tone: 'muted' },
}

export function computeTrust(profile: Profile | null, contracts: Contract[]) {
  const mine = profile
    ? contracts.filter((c) => c.partyA.email === profile.email || c.partyB.email === profile.email)
    : []
  const completed = mine.filter((c) => c.status === 'closed').length
  const disputes = mine.reduce((n, c) => n + c.disputes.length, 0)
  const paidMilestones = mine.flatMap((c) => c.milestones).filter((m) => m.status === 'paid')
  const onTime = paidMilestones.filter((m) => !m.paidAt || m.paidAt.slice(0, 10) <= m.dueDate).length
  const onTimePct = paidMilestones.length ? Math.round((onTime / paidMilestones.length) * 100) : 100
  const verified = Boolean(profile?.emailVerified && profile?.phoneVerified)
  const score = Math.max(
    0,
    Math.min(100, Math.round(onTimePct * 0.5 + Math.min(completed, 5) * 6 + (verified ? 15 : 0) + (profile?.idLast4 ? 5 : 0) - disputes * 12)),
  )
  return { score, completed, disputes, onTimePct, verified, total: mine.length }
}
