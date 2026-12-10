import type { Contract, ForensicTelemetry, LivenessRecord, PartyRole, SignatureRecord } from './types'
import { formatIST } from './format'
import { exportPublicKeyHex, generateSigningKeyPair, signHash } from './crypto'
import { biometricVerify, captureTelemetry } from './forensics'

export type SignStep = 'telemetry' | 'biometric' | 'pki' | 'done'

/**
 * Dual-layer signing: WebAuthn biometric gate, then an ECDSA P-256 signature over the
 * given hash. The private key is generated as non-extractable and discarded after use,
 * so only the public key + signature leave the device.
 */
export async function performSignature(
  contract: Contract,
  party: PartyRole,
  hashToSign: string,
  opts: { liveness?: LivenessRecord; telemetry?: ForensicTelemetry; onStep?: (s: SignStep) => void } = {},
): Promise<SignatureRecord> {
  const signer = party === 'A' ? contract.partyA : contract.partyB
  opts.onStep?.('telemetry')
  const captured = opts.telemetry ?? (await captureTelemetry())
  const now = new Date()
  const telemetry: ForensicTelemetry = { ...captured, utc: now.toISOString(), ist: formatIST(now) }
  opts.onStep?.('biometric')
  const bio = await biometricVerify(hashToSign, { name: signer.name, email: signer.email })
  opts.onStep?.('pki')
  const keys = await generateSigningKeyPair()
  const publicKeyHex = await exportPublicKeyHex(keys.publicKey)
  const signatureHex = await signHash(keys.privateKey, hashToSign)
  opts.onStep?.('done')
  return {
    party,
    signerName: signer.name,
    signedAt: telemetry.utc,
    webauthnCredentialId: bio.credentialId,
    webauthnMode: bio.mode,
    publicKeyHex,
    signatureHex,
    signedHash: hashToSign,
    telemetry,
    liveness: opts.liveness,
  }
}
