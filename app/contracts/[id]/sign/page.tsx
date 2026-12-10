'use client'

import { use } from 'react'
import { AuthGate } from '@/components/auth-gate'
import { SigningRoom } from '@/components/sign/signing-room'

export default function SignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return <AuthGate>{(profile) => <SigningRoom id={id} profile={profile} />}</AuthGate>
}
