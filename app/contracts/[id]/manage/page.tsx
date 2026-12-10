'use client'

import { use } from 'react'
import { AuthGate } from '@/components/auth-gate'
import { ManageContract } from '@/components/manage/manage-contract'

export default function ManagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return <AuthGate>{(profile) => <ManageContract id={id} profile={profile} />}</AuthGate>
}
