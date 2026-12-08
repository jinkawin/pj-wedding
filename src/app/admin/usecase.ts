import { createHash, timingSafeEqual } from 'node:crypto'
import { MAX_INVITES_PER_BATCH, MAX_LINKS_PER_SAVE } from '@/app/admin/limits'
import { postToSheet, type SheetConfig } from '@/libs/googleSheet'
import { cleanGuestName } from '@/libs/guestName'
import { readInvite, type Guest } from '@/libs/inviteToken'
import { ENGLISH_LANGUAGE_NAMES, isLocale } from '@/locale/locales'

// Same limit as the Link column in docs/rsvp-google-sheet/Code.gs. A 100-character Thai name makes a link of about 550.
const MAX_LINK_LENGTH = 2000

export type InviteBatchRequest = { password: string; guests: Guest[] }

export type InviteBatchResult =
  | { ok: true; invites: (Guest & { token: string })[] }
  | { ok: false; reason: 'invalid' | 'unauthorized' | 'unavailable' }

export type InviteLink = Guest & { url: string }

export type SaveLinksRequest = { password: string; links: InviteLink[] }

export type SaveLinksResult =
  | { ok: true; saved: number }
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

function parseInviteLink(raw: unknown): InviteLink | null {
  if (!isRecord(raw)) return null
  const guest = parseGuest(raw)
  const { url } = raw
  if (!guest || typeof url !== 'string' || url.length > MAX_LINK_LENGTH) return null

  return { ...guest, url }
}

/** Checks what the browser sent. Anyone can call the server action directly, so nothing is trusted. */
export function parseInviteBatchRequest(raw: unknown): InviteBatchRequest | null {
  if (!isRecord(raw)) return null
  const { password } = raw
  const guests = parseList(raw.guests, MAX_INVITES_PER_BATCH, parseGuest)
  if (!isPassword(password) || !guests) return null

  return { password, guests }
}

/** Checks the shape of a save request. Whether each link is genuine needs the secret: see `isGenuineInviteLink`. */
export function parseSaveLinksRequest(raw: unknown): SaveLinksRequest | null {
  if (!isRecord(raw)) return null
  const { password } = raw
  const links = parseList(raw.links, MAX_LINKS_PER_SAVE, parseInviteLink)
  if (!isPassword(password) || !links) return null

  return { password, links }
}

// Not URL.parse: the Docker image runs Node 20, which may not have it.
const parseUrl = (text: string): URL | null => {
  try {
    return new URL(text)
  } catch {
    return null
  }
}

/** Whether the link is an http(s) URL whose invite token this server signed for exactly that guest, language and mode. */
export async function isGenuineInviteLink(link: InviteLink, secret: Uint8Array): Promise<boolean> {
  const url = parseUrl(link.url)
  if (!url || (url.protocol !== 'http:' && url.protocol !== 'https:')) return false
  const invite = await readInvite(url.searchParams.get('invite') ?? undefined, secret)

  return invite?.guestName === link.guestName && invite.locale === link.locale && invite.elder === link.elder
}

/** Appends the links to the `Invite links` tab of the RSVP sheet (docs/rsvp-google-sheet). */
export async function sendInviteLinksToSheet(
  links: InviteLink[],
  config: SheetConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<SaveLinksResult> {
  // The sheet is read by people, so it gets words rather than codes.
  const rows = links.map(({ guestName, locale, elder, url }) => ({
    guestName,
    language: ENGLISH_LANGUAGE_NAMES[locale],
    elderFriendly: elder ? 'Yes' : 'No',
    url,
  }))
  const reply = await postToSheet({ type: 'invite-links', links: rows }, config, 'admin', fetchImpl)
  if (!reply) return { ok: false, reason: 'unavailable' }
  // A script deployed before invite links existed adds an empty RSVP row instead and answers without `saved`.
  if (reply.saved !== links.length) {
    logAdminProblem('the sheet script is out of date: paste the new Code.gs and deploy a new version (docs/rsvp-google-sheet)')

    return { ok: false, reason: 'outdated-script' }
  }

  return { ok: true, saved: links.length }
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
