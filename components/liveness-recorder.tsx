'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, CheckCircle2, Video } from 'lucide-react'
import { toast } from 'sonner'
import type { LivenessRecord } from '@/lib/types'
import { randomDigits, sha256Hex } from '@/lib/crypto'
import { Button } from '@/components/ui/button'
import { HashText } from './trust-ui'

const DURATION = 3000

export function LivenessRecorder({ value, onChange }: { value?: LivenessRecord; onChange: (r?: LivenessRecord) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [otp] = useState(() => randomDigits(4))
  const [phase, setPhase] = useState<'idle' | 'preview' | 'recording'>('idle')
  const [countdown, setCountdown] = useState(3)

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), [])

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true })
      streamRef.current = stream
      setPhase('preview')
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          void videoRef.current.play()
        }
      })
    } catch {
      toast.error('Camera unavailable', { description: 'Permission denied or no camera found. Liveness consent is optional.' })
    }
  }

  function record() {
    const stream = streamRef.current
    if (!stream) return
    const mime = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m)) ?? ''
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    const startedAt = performance.now()
    rec.onstop = async () => {
      const blob = new Blob(chunks, { type: rec.mimeType })
      const clipSha256 = await sha256Hex(await blob.arrayBuffer())
      onChange({ otp, clipSha256, durationMs: Math.round(performance.now() - startedAt), sizeBytes: blob.size, mimeType: rec.mimeType || 'video/webm' })
      stream.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      setPhase('idle')
      toast.success('3-second consent clip sealed', { description: 'Clip SHA-256 written into the audit log' })
    }
    setPhase('recording')
    setCountdown(3)
    rec.start()
    const tick = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000)
    setTimeout(() => {
      clearInterval(tick)
      rec.stop()
    }, DURATION)
  }

  if (value) {
    return (
      <div className="flex flex-col gap-1.5 rounded-lg border border-verified/25 bg-verified-soft p-3 text-sm">
        <span className="flex items-center gap-2 font-medium text-verified"><CheckCircle2 className="size-4" aria-hidden /> Liveness consent captured</span>
        <span className="text-xs text-muted-foreground">OTP <span className="font-mono text-foreground">{value.otp}</span> · {(value.durationMs / 1000).toFixed(1)}s · {(value.sizeBytes / 1024).toFixed(0)} KB</span>
        <HashText value={value.clipSha256} label="Clip hash" />
        <button type="button" className="self-start text-xs text-muted-foreground underline" onClick={() => onChange(undefined)}>Discard and re-record</button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {phase === 'idle' ? (
        <Button variant="outline" size="lg" className="h-10" onClick={start}>
          <Camera /> Enable webcam for 3-second consent
        </Button>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-lg bg-primary">
            <video ref={videoRef} muted playsInline className="aspect-video w-full -scale-x-100 object-cover" aria-label="Webcam preview" />
            <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
              <span className="rounded-md bg-primary/80 px-2 py-1 text-xs text-primary-foreground">Read this code aloud</span>
              {phase === 'recording' && (
                <span className="flex items-center gap-1.5 rounded-md bg-danger px-2 py-1 font-mono text-xs text-primary-foreground">
                  <span className="size-2 animate-pulse rounded-full bg-primary-foreground" aria-hidden /> REC {countdown}s
                </span>
              )}
            </div>
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-md bg-card px-4 py-1.5 font-mono text-3xl font-semibold tracking-[0.3em] text-foreground">{otp}</span>
          </div>
          <Button size="lg" className="h-10" onClick={record} disabled={phase === 'recording'}>
            <Video /> {phase === 'recording' ? 'Recording…' : 'Record 3-second consent'}
          </Button>
        </div>
      )}
    </div>
  )
}
