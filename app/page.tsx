import Link from 'next/link'
import { FilePlus2, MessageSquareText, ScanSearch } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { FlowSteps } from '@/components/landing/flow-steps'
import { DemoContractCard } from '@/components/landing/demo-contract-card'

export default function HomePage() {
  return (
    <main className="flex flex-col">
      <section className="border-b">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.1fr_1fr] md:items-center md:py-20">
          <div className="flex flex-col gap-6">
            <span className="w-fit rounded-full border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
              IT Act 2000 · BSA Section 63 · ECDSA P-256
            </span>
            <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
              Turn informal WhatsApp deals into court-ready, tamper-proof digital contracts in 60 seconds.
            </h1>
            <p className="max-w-xl text-pretty leading-relaxed text-muted-foreground">
              EasyContract drafts from your chat, checks it against Indian statute, audits it for fairness, seals it with your fingerprint and a cryptographic key, and issues a 3-page PDF that anyone can verify for tampering.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Link href="/contracts/new" className={buttonVariants({ size: 'lg', className: 'h-11 px-4' })}>
                <FilePlus2 /> Create New Contract
              </Link>
              <Link href="/contracts/new?mode=chat" className={buttonVariants({ size: 'lg', variant: 'outline', className: 'h-11 px-4' })}>
                <MessageSquareText /> Paste WhatsApp Chat to Draft
              </Link>
              <Link href="/verify" className={buttonVariants({ size: 'lg', variant: 'ghost', className: 'h-11 px-4' })}>
                <ScanSearch /> Verify a Document
              </Link>
            </div>
          </div>
          <DemoContractCard />
        </div>
      </section>

      <section aria-labelledby="flow-title" className="mx-auto w-full max-w-6xl px-4 py-14">
        <div className="mb-8 flex flex-col gap-2">
          <h2 id="flow-title" className="text-2xl font-semibold tracking-tight">From chat to evidence in four steps</h2>
          <p className="text-muted-foreground">Select a step to see what happens under the hood.</p>
        </div>
        <FlowSteps />
      </section>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <span>EasyContract — Digital trust for everyday agreements.</span>
          <span>Not a substitute for legal advice. Excluded instruments under the IT Act First Schedule are blocked.</span>
        </div>
      </footer>
    </main>
  )
}
