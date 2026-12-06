import { createHash, timingSafeEqual } from 'node:crypto'
import { cleanGuestName } from '@/libs/guestName'

export type InviteRequest = { password: string; guestName: string }

export type InviteResult =
  | { ok: true; token: string; guestName: string }
  | { ok: false; reason: 'invalid' | 'unauthorized' | 'unavailable' }

/** Checks what the browser sent. Anyone can call the server action directly, so nothing is trusted. */
export function parseInviteRequest(raw: unknown): InviteRequest | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { password, guestName } = raw as Record<string, unknown>
  const name = cleanGuestName(guestName)
  if (typeof password !== 'string' || password.length === 0 || !name) return null

  return { password, guestName: name }
}

export function readAdminPassword(env: Record<string, string | undefined> = process.env): string | null {
  const password = env.ADMIN_PASSWORD?.trim()

  return password || null
}

const sha256 = (text: string) => createHash('sha256').update(text).digest()

/** Compares fixed-length digests in constant time, so the response time says nothing about the password. */
export function isAdminPassword(given: string, expected: string): boolean {
  return timingSafeEqual(sha256(given), sha256(expected))
}

/** Server-side log for a broken setup. Never pass the password or the secret. */
export function logAdminProblem(message: string) {
  // eslint-disable-next-line no-console -- the only record of a missing setup; the project has no logger
  console.error(`[admin] ${message}`)
}
