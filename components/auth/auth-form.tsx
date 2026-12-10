'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { store } from '@/lib/store'
import { randomDigits } from '@/lib/crypto'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

type OtpTarget = 'email' | 'phone'

function OtpField({
  target,
  destination,
  verified,
  onVerified,
}: {
  target: OtpTarget
  destination: string
  verified: boolean
  onVerified: () => void
}) {
  const [sent, setSent] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const valid = target === 'email' ? /^\S+@\S+\.\S+$/.test(destination) : /^[6-9]\d{9}$/.test(destination.replace(/\D/g, '').slice(-10))

  if (verified) {
    return <span className="flex items-center gap-1 text-xs text-verified"><CheckCircle2 className="size-3.5" aria-hidden /> Verified</span>
  }
  if (!sent) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!valid}
        onClick={() => {
          const otp = randomDigits(6)
          setSent(otp)
          toast.info(`OTP sent to ${destination}`, { description: `Demo mode — your code is ${otp}`, duration: 10000 })
        }}
      >
        Send OTP
      </Button>
    )
  }
  return (
    <div className="flex items-center gap-2">
      <Input
        aria-label={`${target === 'email' ? 'Email' : 'Mobile'} OTP`}
        inputMode="numeric"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        className="h-8 w-24 font-mono tracking-widest"
        placeholder="------"
      />
      <Button
        type="button"
        size="sm"
        onClick={() => {
          if (code === sent) {
            onVerified()
            toast.success(`${target === 'email' ? 'Email' : 'Mobile number'} verified`)
          } else toast.error('Incorrect OTP')
        }}
      >
        Verify
      </Button>
    </div>
  )
}

export function AuthForm() {
  const router = useRouter()
  const [mode, setMode] = useState<'signin' | 'signup'>('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [idType, setIdType] = useState<'PAN' | 'Aadhaar'>('PAN')
  const [idLast4, setIdLast4] = useState('')
  const [emailVerified, setEmailVerified] = useState(false)
  const [phoneVerified, setPhoneVerified] = useState(false)

  const canSubmit = mode === 'signin' ? emailVerified : name.trim().length > 2 && emailVerified && phoneVerified

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return
    store.signIn({
      name: mode === 'signin' ? name.trim() || email.split('@')[0] : name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      idType: idLast4 ? idType : undefined,
      idLast4: idLast4 || undefined,
      emailVerified,
      phoneVerified,
      createdAt: new Date().toISOString(),
    })
    toast.success(mode === 'signup' ? 'Identity created' : 'Signed in')
    router.push('/dashboard')
  }

  return (
    <div className="flex flex-col gap-6 rounded-xl border bg-card p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{mode === 'signup' ? 'Create your verified identity' : 'Sign in'}</h1>
        <p className="text-sm text-muted-foreground">Every signature is bound to a multi-factor verified identity.</p>
      </div>

      <Button
        size="lg"
        variant="outline"
        className="h-10 border-pki/30 bg-pki-soft text-pki hover:bg-pki-soft/70"
        onClick={() => {
          store.demoLogin()
          toast.success('Signed in as Aarav Mehta (demo)')
          router.push('/dashboard')
        }}
      >
        <Zap /> Demo Quick-Login
      </Button>

      <div role="tablist" aria-label="Auth mode" className="grid grid-cols-2 rounded-md border p-0.5">
        {(['signup', 'signin'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn('rounded px-3 py-1.5 text-sm', mode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}
          >
            {m === 'signup' ? 'Sign up' : 'Sign in'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4">
        {mode === 'signup' && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Full legal name</Label>
            <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="As on your government ID" required />
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="email">Email address</Label>
            <OtpField target="email" destination={email} verified={emailVerified} onVerified={() => setEmailVerified(true)} />
          </div>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setEmailVerified(false) }} placeholder="you@example.com" required />
        </div>
        {mode === 'signup' && (
          <>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="phone">Mobile number</Label>
                <OtpField target="phone" destination={phone} verified={phoneVerified} onVerified={() => setPhoneVerified(true)} />
              </div>
              <Input id="phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setPhoneVerified(false) }} placeholder="+91 98765 43210" required />
            </div>
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-sm font-medium">Government ID (optional, masked)</legend>
              <div className="flex gap-2">
                <select
                  aria-label="ID type"
                  value={idType}
                  onChange={(e) => setIdType(e.target.value as 'PAN' | 'Aadhaar')}
                  className="h-9 rounded-md border bg-card px-2 text-sm"
                >
                  <option value="PAN">PAN</option>
                  <option value="Aadhaar">Aadhaar</option>
                </select>
                <Input
                  aria-label="Last 4 characters of ID"
                  maxLength={4}
                  value={idLast4}
                  onChange={(e) => setIdLast4(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="Last 4"
                  className="font-mono"
                />
              </div>
              <p className="text-xs text-muted-foreground">Only the last 4 characters are stored — never your full ID number.</p>
            </fieldset>
          </>
        )}
        <Button type="submit" size="lg" className="h-10" disabled={!canSubmit}>
          {mode === 'signup' ? 'Create verified identity' : 'Sign in'}
        </Button>
        {!canSubmit && (
          <p className="text-center text-xs text-muted-foreground">
            {mode === 'signup' ? 'Verify your email and mobile with OTP to continue.' : 'Verify your email with OTP to continue.'}
          </p>
        )}
      </form>
    </div>
  )
}
