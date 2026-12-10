'use client'

import { toast } from 'sonner'
import type { Contract } from './types'
import { store } from './store'

/** Generates the 3-page PDF, records its SHA-256 immutably and triggers a download. */
export async function downloadContractPdf(contract: Contract) {
  if (contract.signatures.length < 2) {
    toast.error('Both parties must sign before the legal PDF can be generated')
    return
  }
  const id = toast.loading('Rendering 3-page court-ready PDF…')
  try {
    const { generateContractPdf, downloadBytes } = await import('./pdf')
    const { bytes, sha256 } = await generateContractPdf(contract, window.location.origin)
    const latest = store.getContract(contract.id) ?? contract
    if (!latest.pdfRecords.some((r) => r.sha256 === sha256)) {
      store.upsertContract({
        ...latest,
        pdfRecords: [...latest.pdfRecords, { version: latest.version, sha256, generatedAt: new Date().toISOString() }],
      })
    }
    downloadBytes(bytes, `${contract.id}-legal-agreement.pdf`)
    toast.success('PDF downloaded & SHA-256 sealed', { id, description: `${sha256.slice(0, 20)}…` })
  } catch (err) {
    console.error('[EasyContract] PDF generation failed', err)
    toast.error('Could not generate PDF', { id })
  }
}

export async function downloadNoDuesPdf(contract: Contract) {
  const id = toast.loading('Rendering No-Dues certificate…')
  try {
    const { generateNoDuesPdf, downloadBytes } = await import('./pdf')
    const { bytes, sha256 } = await generateNoDuesPdf(contract)
    const latest = store.getContract(contract.id) ?? contract
    store.upsertContract({ ...latest, closure: { ...latest.closure, noDuesSha256: sha256 } })
    downloadBytes(bytes, `${contract.id}-no-dues-certificate.pdf`)
    toast.success('No-Dues certificate downloaded', { id })
  } catch (err) {
    console.error('[EasyContract] No-dues PDF failed', err)
    toast.error('Could not generate certificate', { id })
  }
}
