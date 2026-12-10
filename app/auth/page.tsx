import type { Metadata } from 'next'
import { AuthForm } from '@/components/auth/auth-form'
import { PageShell } from '@/components/trust-ui'

export const metadata: Metadata = { title: 'Sign in — EasyContract' }

export default function AuthPage() {
  return (
    <PageShell className="max-w-lg">
      <AuthForm />
    </PageShell>
  )
}
