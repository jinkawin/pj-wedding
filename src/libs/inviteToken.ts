import { SignJWT, jwtVerify } from 'jose'
import { cleanGuestName } from '@/libs/guestName'
import { isLocale, type Locale } from '@/locale/locales'

const ALGORITHM = 'HS256'
const MIN_SECRET_LENGTH = 32

/** A guest to make an invite link for, the language the link opens in, and whether it shows the elder-friendly site. */
export type Guest = { guestName: string; locale: Locale; elder: boolean }

/** What a signed invite link says about its guest. */
export type Invite = {
  guestName: string
  /** Null for links made before links carried a language, or in a language the site no longer offers. */
  locale: Locale | null
  /** False for links made before links could ask for the elder-friendly site. */
  elder: boolean
}

/** Server-only: the secret signs invite links, so it must never reach the browser. */
export function readInviteSecret(env: Record<string, string | undefined> = process.env): Uint8Array | null {
  const secret = env.INVITE_TOKEN_SECRET?.trim()

  return secret && secret.length >= MIN_SECRET_LENGTH ? new TextEncoder().encode(secret) : null
}

export function signInviteToken(guest: Guest, secret: Uint8Array): Promise<string> {
  // Only an elder link carries the claim, so every other link stays as short as before.
  return new SignJWT({ name: guest.guestName, lang: guest.locale, ...(guest.elder && { elder: true }) })
    .setProtectedHeader({ alg: ALGORITHM })
    .setIssuedAt()
    .sign(secret)
}

/** The guest an invite link was made for, or null when the link has no valid token. */
export async function readInvite(token: string | undefined, secret: Uint8Array | null): Promise<Invite | null> {
  if (!token || !secret) return null
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: [ALGORITHM] })
    const guestName = cleanGuestName(payload.name)

    return guestName ? { guestName, locale: isLocale(payload.lang) ? payload.lang : null, elder: payload.elder === true } : null
  } catch {
    return null
  }
}
