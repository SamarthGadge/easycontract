'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, FilePlus2, MessageSquareText, ScanSearch, UsersRound } from 'lucide-react'

const ACTIONS = [
  { href: '/contracts/new', label: 'Create contract', desc: 'Pick a template and draft', icon: FilePlus2 },
  { href: '/contracts/new#whatsapp', label: 'Draft from WhatsApp', desc: 'Paste a chat in the builder', icon: MessageSquareText },
  { href: '/signing', label: 'Signing queue', desc: 'Contracts awaiting signatures', icon: UsersRound },
  { href: '/verify', label: 'Verify a PDF', desc: 'Check for tampering', icon: ScanSearch },
]

export function QuickActions() {
  return (
    <section aria-labelledby="quick-actions" className="flex flex-col gap-3">
      <h2 id="quick-actions" className="text-sm font-medium text-muted-foreground">Quick actions</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {ACTIONS.map((a, i) => (
          <motion.div
            key={a.href}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.05, duration: 0.4 }}
          >
            <Link
              href={a.href}
              className="glass group flex items-center gap-3 rounded-xl p-3 outline-none transition-all hover:-translate-y-0.5 hover:border-primary/35 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary transition-colors group-hover:border-primary/40">
                <a.icon className="size-5" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium">{a.label}</span>
                <span className="truncate text-xs text-muted-foreground">{a.desc}</span>
              </span>
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden />
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
