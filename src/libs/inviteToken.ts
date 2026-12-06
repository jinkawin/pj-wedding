import { SignJWT, jwtVerify } from 'jose'
import { cleanGuestName } from '@/libs/guestName'

const ALGORITHM = 'HS256'
const MIN_SECRET_LENGTH = 32

/** Server-only: the secret signs invite links, so it must never reach the browser. */
export function readInviteSecret(env: Record<string, string | undefined> = process.env): Uint8Array | null {
  const secret = env.INVITE_TOKEN_SECRET?.trim()

  return secret && secret.length >= MIN_SECRET_LENGTH ? new TextEncoder().encode(secret) : null
}

export function signInviteToken(guestName: string, secret: Uint8Array): Promise<string> {
  return new SignJWT({ name: guestName }).setProtectedHeader({ alg: ALGORITHM }).setIssuedAt().sign(secret)
}

/** The guest name from an invite link, or null when the link has no valid token. */
export async function readGuestName(token: string | undefined, secret: Uint8Array | null): Promise<string | null> {
  if (!token || !secret) return null
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: [ALGORITHM] })

    return cleanGuestName(payload.name)
  } catch {
    return null
  }
}
