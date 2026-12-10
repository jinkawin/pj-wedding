import { createHash, timingSafeEqual } from 'node:crypto'
import { MAX_INVITES_PER_BATCH } from '@/app/admin/limits'
import { postToSheet, type SheetConfig } from '@/libs/googleSheet'
import { cleanGuestName } from '@/libs/guestName'
import type { Guest } from '@/libs/inviteToken'
import { isLocale } from '@/locale/locales'

export type InviteBatchRequest = { password: string; guests: Guest[] }

export type InviteBatchResult =
  | { ok: true; invites: (Guest & { token: string })[] }
  | { ok: false; reason: 'invalid' | 'unauthorized' | 'unavailable' }

export type FillLinksRequest = { password: string }

export type FillLinksResult =
  | { ok: true; made: number; missingTabs: string[] }
  | { ok: false; reason: 'invalid' | 'unauthorized' | 'unavailable' | 'outdated-script' }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

const isPassword = (value: unknown): value is string => typeof value === 'string' && value.length > 0

/** Every item parsed, or null unless the value is an array of 1 to `max` items that all parse. */
function parseList<T>(value: unknown, max: number, parseItem: (item: unknown) => T | null): T[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > max) return null
  const items = value.map(parseItem)

  return items.every((item): item is T => item !== null) ? items : null
}

function parseGuest(raw: unknown): Guest | null {
  if (!isRecord(raw)) return null
  const guestName = cleanGuestName(raw.guestName)
  const { locale, elder } = raw
  if (!guestName || !isLocale(locale) || typeof elder !== 'boolean') return null

  return { guestName, locale, elder }
}

/** Checks what the browser sent. Anyone can call the server action directly, so nothing is trusted. */
export function parseInviteBatchRequest(raw: unknown): InviteBatchRequest | null {
  if (!isRecord(raw)) return null
  const { password } = raw
  const guests = parseList(raw.guests, MAX_INVITES_PER_BATCH, parseGuest)
  if (!isPassword(password) || !guests) return null

  return { password, guests }
}

export function parseFillLinksRequest(raw: unknown): FillLinksRequest | null {
  if (!isRecord(raw) || !isPassword(raw.password)) return null

  return { password: raw.password }
}

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0

const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')

/** Asks the sheet script to give every guest in the bride-list and groom-list tabs who has no short link yet their own. */
export async function fillGuestListLinks(config: SheetConfig, fetchImpl: typeof fetch = fetch): Promise<FillLinksResult> {
  const reply = await postToSheet({ type: 'make-invite-links' }, config, 'admin', fetchImpl)
  if (!reply) return { ok: false, reason: 'unavailable' }
  const { made, missingTabs = [] } = reply
  // A script deployed before this request existed saves it as an empty RSVP row and answers without `made`.
  if (!isCount(made) || !isTextList(missingTabs)) {
    logAdminProblem('the sheet script is out of date: paste the new Code.gs and deploy a new version (docs/rsvp-google-sheet)')

    return { ok: false, reason: 'outdated-script' }
  }

  return { ok: true, made, missingTabs }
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
