import type { AuditEvent, Contract, Profile } from './types'

export function myContracts(contracts: Contract[], profile: Profile) {
  return contracts.filter(
    (c) => c.partyA.email === profile.email || c.partyB.email === profile.email || c.ownerEmail === profile.email,
  )
}

export function contractCounts(mine: Contract[]) {
  return {
    total: mine.length,
    signed: mine.filter((c) => ['executed', 'closed', 'disputed'].includes(c.status)).length,
    pending: mine.filter((c) => ['awaiting_signatures', 'partially_signed'].includes(c.status)).length,
    // The builder seals a contract on creation; there is no persisted draft state yet.
    drafts: 0,
  }
}

export interface ActivityItem extends AuditEvent {
  contractId: string
  contractTitle: string
}

export function recentActivity(mine: Contract[], limit = 6): ActivityItem[] {
  return mine
    .flatMap((c) => c.audit.map((e) => ({ ...e, contractId: c.id, contractTitle: c.title })))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, limit)
}

export interface DeadlineItem {
  key: string
  contractId: string
  contractTitle: string
  label: string
  dueDate: string
  amount?: number
  daysLeft: number
}

function daysUntil(date: string, now: Date) {
  const due = new Date(`${date.slice(0, 10)}T00:00:00`)
  const today = new Date(now.toISOString().slice(0, 10) + 'T00:00:00')
  return Math.round((due.getTime() - today.getTime()) / 86_400_000)
}

export function upcomingDeadlines(mine: Contract[], now = new Date(), limit = 5): DeadlineItem[] {
  const items: DeadlineItem[] = []
  for (const c of mine) {
    if (c.status === 'closed') continue
    for (const m of c.milestones) {
      if (m.status !== 'pending' || !m.dueDate) continue
      items.push({
        key: `${c.id}-${m.id}`,
        contractId: c.id,
        contractTitle: c.title,
        label: m.title,
        dueDate: m.dueDate,
        amount: m.amount,
        daysLeft: daysUntil(m.dueDate, now),
      })
    }
    if (c.deadline && c.milestones.every((m) => m.dueDate !== c.deadline)) {
      items.push({
        key: `${c.id}-deadline`,
        contractId: c.id,
        contractTitle: c.title,
        label: 'Delivery deadline',
        dueDate: c.deadline,
        daysLeft: daysUntil(c.deadline, now),
      })
    }
  }
  return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, limit)
}
