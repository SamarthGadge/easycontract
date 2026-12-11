import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowRight, Bot, MessageSquareText, Radar, Scale } from 'lucide-react'
import { PageShell } from '@/components/trust-ui'
import { PageHeading } from '@/components/app-shell/page-heading'

export const metadata: Metadata = { title: 'AI Assistant — EasyContract' }

const AVAILABLE = [
  { href: '/contracts/new', icon: MessageSquareText, title: 'WhatsApp term extraction', desc: 'Parse a pasted chat into parties, value, deadline and deliverables.' },
  { href: '/contracts/new', icon: Scale, title: 'Statutory checks', desc: 'Indian Contract Act and stamp-duty checks inside the builder.' },
  { href: '/risk', icon: Radar, title: 'Fairness audit', desc: 'Review flagged one-sided clauses across your contracts.' },
]

export default function AssistantPage() {
  return (
    <PageShell className="flex flex-col gap-6">
      <PageHeading
        title="AI Assistant"
        description="A conversational assistant for drafting and explaining clauses is planned for EasyContract 2.0. It is not connected to a model yet, so no chat is available here."
      />

      <section className="glass relative flex flex-col items-center gap-4 overflow-hidden rounded-3xl p-10 text-center">
        <div className="bg-brand-gradient pointer-events-none absolute inset-x-0 top-0 h-px opacity-70" aria-hidden />
        <span className="flex size-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
          <Bot className="size-6" aria-hidden />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-medium">Assistant not connected</h2>
          <p className="max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
            The next step is wiring this page to the AI Gateway with server-side access to your contracts. Until then, use the analysis tools that already run today.
          </p>
        </div>
      </section>

      <section aria-labelledby="available-now" className="flex flex-col gap-3">
        <h2 id="available-now" className="text-sm font-medium text-muted-foreground">Available now</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {AVAILABLE.map((a) => (
            <Link
              key={a.title}
              href={a.href}
              className="glass group flex flex-col gap-3 rounded-2xl p-5 outline-none transition-colors hover:border-primary/35 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <a.icon className="size-5 text-primary" aria-hidden />
              <span className="font-medium">{a.title}</span>
              <span className="text-pretty text-sm leading-relaxed text-muted-foreground">{a.desc}</span>
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          ))}
        </div>
      </section>
    </PageShell>
  )
}
