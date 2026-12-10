import { Suspense } from 'react'
import type { Metadata } from 'next'
import { VerifyPortal } from '@/components/verify/verify-portal'
import { LoadingBlock } from '@/components/trust-ui'

export const metadata: Metadata = {
  title: 'Verify a Contract — EasyContract',
  description: 'Public QR and PDF tamper verification for EasyContract agreements.',
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <VerifyPortal />
    </Suspense>
  )
}
