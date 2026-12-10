import { Suspense } from 'react'
import type { Metadata } from 'next'
import { ContractBuilder } from '@/components/builder/contract-builder'
import { LoadingBlock } from '@/components/trust-ui'

export const metadata: Metadata = { title: 'New Contract — EasyContract' }

export default function NewContractPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <ContractBuilder />
    </Suspense>
  )
}
