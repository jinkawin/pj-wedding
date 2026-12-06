import type { Locale } from '@/locale/I18nContext'

export const MAX_FOLLOWERS = 20
export const MAX_CHILDREN = 10
const MAX_NAME_LENGTH = 100
const SHEET_TIMEOUT_MS = 10_000

export type Party = 'groom' | 'bride'
export type Attendance = 'attending' | 'declined'

export type RsvpInput = {
  name: string
  nickname: string
  followersCount: number
  childrenCount: number
  party: Party
  attendance: Attendance
  locale: Locale
}

export type RsvpResult = { ok: true } | { ok: false; reason: 'invalid' | 'unavailable' }

export type SheetConfig = { url: string; secret: string }

// The sheet is read by people, so it gets words rather than codes.
const PARTY_LABELS: Record<Party, string> = { groom: 'Groom', bride: 'Bride' }
const ATTENDANCE_LABELS: Record<Attendance, string> = { attending: 'Attending', declined: 'Declined' }
const LANGUAGE_LABELS: Record<Locale, string> = {
  en: 'English',
  th: 'Thai',
  cn: 'Chinese',
  hi: 'Hindi',
  ne: 'Nepali',
  id: 'Indonesian',
  lo: 'Lao',
}

const isOneOf = <T extends string>(value: unknown, options: Record<T, string>): value is T =>
  typeof value === 'string' && Object.hasOwn(options, value)

const isWholeNumberBetween = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max

const cleanName = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()

  return trimmed.length > 0 && trimmed.length <= MAX_NAME_LENGTH ? trimmed : null
}

/** Checks what the browser sent. Anyone can call the server action directly, so nothing is trusted. */
export function parseRsvp(raw: unknown): RsvpInput | null {
  if (typeof raw !== 'object' || raw === null) return null
  const input = raw as Record<string, unknown>

  const name = cleanName(input.name)
  const nickname = cleanName(input.nickname)
  const { followersCount, childrenCount, party, attendance, locale } = input
  if (!name || !nickname) return null
  if (!isWholeNumberBetween(followersCount, 1, MAX_FOLLOWERS)) return null
  if (!isWholeNumberBetween(childrenCount, 0, MAX_CHILDREN)) return null
  if (!isOneOf(party, PARTY_LABELS) || !isOneOf(attendance, ATTENDANCE_LABELS) || !isOneOf(locale, LANGUAGE_LABELS)) {
    return null
  }

  return { name, nickname, followersCount, childrenCount, party, attendance, locale }
}

export function readSheetConfig(env: Record<string, string | undefined> = process.env): SheetConfig | null {
  const url = env.RSVP_SHEET_SCRIPT_URL?.trim()
  const secret = env.RSVP_SHEET_SECRET?.trim()

  return url && secret ? { url, secret } : null
}

/** Server-side log, so a broken sheet setup shows up in the hosting logs. Never pass guest details or the secret. */
export function logRsvpProblem(message: string, detail?: unknown) {
  // eslint-disable-next-line no-console -- the only record of a failed save; the project has no logger
  console.error(`[rsvp] ${message}`, ...(detail === undefined ? [] : [detail]))
}

/** Sends one RSVP row to the Google Apps Script web app. Returns whether the sheet confirmed it. */
export async function sendRsvpToSheet(
  rsvp: RsvpInput,
  config: SheetConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const payload = {
    secret: config.secret,
    name: rsvp.name,
    nickname: rsvp.nickname,
    party: PARTY_LABELS[rsvp.party],
    followersCount: rsvp.followersCount,
    childrenCount: rsvp.childrenCount,
    attendance: ATTENDANCE_LABELS[rsvp.attendance],
    language: LANGUAGE_LABELS[rsvp.locale],
  }

  try {
    const response = await fetchImpl(config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: AbortSignal.timeout(SHEET_TIMEOUT_MS),
      cache: 'no-store',
    })
    if (!response.ok) {
      logRsvpProblem(`sheet answered with HTTP ${response.status}`)

      return false
    }
    const result: unknown = await response.json()
    const saved = typeof result === 'object' && result !== null && (result as { ok?: unknown }).ok === true
    if (!saved) logRsvpProblem('sheet refused the row', result)

    return saved
  } catch (error) {
    logRsvpProblem('sheet could not be reached', error)

    return false
  }
}
