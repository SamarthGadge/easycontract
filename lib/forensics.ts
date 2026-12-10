import type { DeviceFingerprint, ForensicTelemetry } from './types'
import { formatIST } from './format'
import { bytesToHex, randomHex } from './crypto'

export function captureDevice(): DeviceFingerprint {
  const ua = navigator.userAgent
  let os = 'Unknown OS'
  if (/Windows NT/.test(ua)) os = 'Windows'
  else if (/Android/.test(ua)) os = `Android ${ua.match(/Android ([\d.]+)/)?.[1] ?? ''}`.trim()
  else if (/iPhone|iPad/.test(ua)) os = `iOS ${ua.match(/OS ([\d_]+)/)?.[1]?.replace(/_/g, '.') ?? ''}`.trim()
  else if (/Mac OS X/.test(ua)) os = 'macOS'
  else if (/Linux/.test(ua)) os = 'Linux'

  let browser = 'Unknown'
  if (/Edg\//.test(ua)) browser = `Edge ${ua.match(/Edg\/([\d]+)/)?.[1]}`
  else if (/Chrome\//.test(ua)) browser = `Chrome ${ua.match(/Chrome\/([\d]+)/)?.[1]}`
  else if (/Firefox\//.test(ua)) browser = `Firefox ${ua.match(/Firefox\/([\d]+)/)?.[1]}`
  else if (/Safari\//.test(ua)) browser = `Safari ${ua.match(/Version\/([\d.]+)/)?.[1] ?? ''}`.trim()

  return {
    userAgent: ua,
    os,
    browser,
    screen: `${window.screen.width}x${window.screen.height} @${window.devicePixelRatio}x`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    language: navigator.language,
  }
}

export function captureGPS(): Promise<{ gps: ForensicTelemetry['gps']; status: string }> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve({ gps: null, status: 'Geolocation API unavailable' })
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          gps: { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: Math.round(pos.coords.accuracy) },
          status: 'Captured via navigator.geolocation',
        }),
      (err) => resolve({ gps: null, status: err.code === 1 ? 'Permission denied by signer' : 'Position unavailable' }),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    )
  })
}

export async function captureIP(): Promise<{ ip: string; source: 'ipify' | 'fallback' }> {
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 5000)
    const res = await fetch('https://api.ipify.org?format=json', { signal: ctrl.signal })
    clearTimeout(t)
    const data = (await res.json()) as { ip: string }
    if (data.ip) return { ip: data.ip, source: 'ipify' }
  } catch {
    // network blocked — fall through
  }
  return { ip: 'Unavailable (network blocked)', source: 'fallback' }
}

export async function captureTelemetry(): Promise<ForensicTelemetry> {
  const [gpsResult, ipResult] = await Promise.all([captureGPS(), captureIP()])
  const now = new Date()
  return {
    gps: gpsResult.gps,
    gpsStatus: gpsResult.status,
    ip: ipResult.ip,
    ipSource: ipResult.source,
    device: captureDevice(),
    utc: now.toISOString(),
    ist: formatIST(now),
  }
}

/* ---------------- WebAuthn biometric step ---------------- */

export async function platformAuthenticatorAvailable(): Promise<boolean> {
  try {
    return (
      typeof window !== 'undefined' &&
      'PublicKeyCredential' in window &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    )
  } catch {
    return false
  }
}

/**
 * Prompts the device's native biometric (Touch ID / Android fingerprint / Windows Hello).
 * The challenge binds the prompt to the contract hash. Falls back to a simulated sensor
 * when the browser has no platform authenticator or runs inside a restricted iframe.
 */
export async function biometricVerify(
  challengeHex: string,
  user: { name: string; email: string },
): Promise<{ credentialId: string; mode: 'platform' | 'simulated'; note: string }> {
  if (await platformAuthenticatorAvailable()) {
    try {
      const challenge = new Uint8Array(challengeHex.match(/.{2}/g)!.slice(0, 32).map((h) => parseInt(h, 16)))
      const userId = new TextEncoder().encode(user.email).slice(0, 64)
      const cred = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: 'EasyContract' },
          user: { id: userId, name: user.email, displayName: user.name },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 },
            { type: 'public-key', alg: -257 },
          ],
          authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
          timeout: 60000,
          attestation: 'none',
        },
      })) as PublicKeyCredential | null
      if (cred) return { credentialId: bytesToHex(cred.rawId), mode: 'platform', note: 'Verified via platform authenticator' }
    } catch (err) {
      const name = err instanceof Error ? err.name : ''
      if (name === 'NotAllowedError') throw new Error('Biometric prompt was cancelled')
      // SecurityError (e.g. inside a preview iframe) — fall back to simulated sensor
    }
  }
  await new Promise((r) => setTimeout(r, 1400))
  return { credentialId: randomHex(16), mode: 'simulated', note: 'Simulated biometric sensor (no platform authenticator available)' }
}
