'use client'

import Link from 'next/link'
import { FilePlus2 } from 'lucide-react'
import { useAppState } from '@/lib/store'
import { AuthGate } from '@/components/auth-gate'
import { PageShell } from '@/components/trust-ui'
import { PageHeading } from '@/components/app-shell/page-heading'
import { ContractTable } from '@/components/contracts/contract-table'
import { buttonVariants } from '@/components/ui/button'
import { myContracts } from '@/lib/dashboard'
import type { Profile } from '@/lib/types'

function MyContracts({ profile }: { profile: Profile }) {
  const { contracts } = useAppState()
  return (
    <PageShell className="flex flex-col gap-6">
      <PageHeading
        title="My Contracts"
        description="Every agreement you created or received. Open the signing room, download the sealed PDF, or manage milestones and No-Dues closure."
        action={
          <Link href="/contracts/new" className={buttonVariants({ size: 'lg', className: 'h-10' })}>
            <FilePlus2 /> New Contract
          </Link>
        }
      />
      <ContractTable mine={myContracts(contracts, profile)} profile={profile} />
    </PageShell>
  )
}

export default function ContractsPage() {
  return <AuthGate>{(profile) => <MyContracts profile={profile} />}</AuthGate>
}
