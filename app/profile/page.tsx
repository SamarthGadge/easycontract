'use client'

import { useRouter } from 'next/navigation'
import { BadgeCheck, LogOut, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { store, useAppState } from '@/lib/store'
import { AuthGate } from '@/components/auth-gate'
import { TrustBadge } from '@/components/trust-badge'
import { Field, PageShell, Pill } from '@/components/trust-ui'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/format'

export default function ProfilePage() {
  const { contracts } = useAppState()
  const router = useRouter()
  return (
    <AuthGate>
      {(profile) => (
        <PageShell className="flex max-w-3xl flex-col gap-6">
          <h1 className="text-2xl font-semibold tracking-tight">Trust Profile</h1>
          <TrustBadge profile={profile} contracts={contracts} />
          <section aria-labelledby="identity" className="flex flex-col gap-4 rounded-xl border bg-card p-5">
            <h2 id="identity" className="font-semibold">Verified identity</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="Full legal name">{profile.name}</Field>
              <Field label="Email">
                <span className="flex flex-wrap items-center gap-2">{profile.email} {profile.emailVerified && <Pill tone="verified"><BadgeCheck className="size-3" /> OTP verified</Pill>}</span>
              </Field>
              <Field label="Mobile">
                <span className="flex flex-wrap items-center gap-2"><span className="font-mono">{profile.phone || '—'}</span> {profile.phoneVerified && <Pill tone="verified"><BadgeCheck className="size-3" /> OTP verified</Pill>}</span>
              </Field>
              <Field label="Government ID">
                <span className="font-mono">{profile.idLast4 ? `${profile.idType} •••• ${profile.idLast4}` : 'Not provided'}</span>
              </Field>
              <Field label="Member since">{formatDate(profile.createdAt)}</Field>
            </dl>
          </section>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Your score rises with every contract closed through a mutual No-Dues certificate and falls with each formal dispute notice.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              onClick={async () => {
                await store.resetDemo()
                toast.success('Demo contracts restored')
              }}
            >
              <RotateCcw /> Reset demo data
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                store.signOut()
                toast('Signed out')
                router.push('/')
              }}
            >
              <LogOut /> Sign out
            </Button>
          </div>
        </PageShell>
      )}
    </AuthGate>
  )
}
