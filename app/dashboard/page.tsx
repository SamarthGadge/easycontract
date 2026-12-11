'use client'

import { useAppState } from '@/lib/store'
import { AuthGate } from '@/components/auth-gate'
import { PageShell } from '@/components/trust-ui'
import { WelcomeHero } from '@/components/dashboard/welcome-hero'
import { StatCards } from '@/components/dashboard/stat-cards'
import { QuickActions } from '@/components/dashboard/quick-actions'
import { RecentActivity } from '@/components/dashboard/recent-activity'
import { UpcomingDeadlines } from '@/components/dashboard/upcoming-deadlines'
import { computeTrust } from '@/lib/format'
import { contractCounts, myContracts, recentActivity, upcomingDeadlines } from '@/lib/dashboard'
import type { Profile } from '@/lib/types'

function Dashboard({ profile }: { profile: Profile }) {
  const { contracts } = useAppState()
  const mine = myContracts(contracts, profile)
  const counts = contractCounts(mine)
  const trust = computeTrust(profile, contracts)

  return (
    <PageShell className="flex flex-col gap-6">
      <WelcomeHero profile={profile} trustScore={trust.score} pending={counts.pending} />
      <StatCards {...counts} />
      <QuickActions />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <RecentActivity items={recentActivity(mine)} />
        <UpcomingDeadlines items={upcomingDeadlines(mine)} />
      </div>
    </PageShell>
  )
}

export default function DashboardPage() {
  return <AuthGate>{(profile) => <Dashboard profile={profile} />}</AuthGate>
}
