import { postToSheet, readSheetConfig, type SheetConfig } from '@/libs/googleSheet'
import { cleanGuestName } from '@/libs/guestName'
import { readInviteSecret, signInviteToken, type Guest } from '@/libs/inviteToken'
import { DEFAULT_LOCALE, isLocale } from '@/locale/locales'

// The sheet script makes 8-character IDs; a few more lengths allow for IDs typed into the sheet by hand.
const INVITE_ID_PATTERN = /^[A-Za-z0-9]{6,32}$/

/** Whether text looks like a short invite ID, so nonsense never reaches the sheet. */
export const isInviteId = (id: string) => INVITE_ID_PATTERN.test(id)

/** Server-side log for a short link that could not greet its guest. Never pass guest details or secrets. */
function logInviteProblem(message: string) {
  // eslint-disable-next-line no-console -- the only record of a broken setup; the project has no logger
  console.error(`[invite] ${message}`)
}

/** The guest in the sheet script's answer to a lookup, or null when the ID is not in the guest lists. */
export function parseLookupReply(reply: Record<string, unknown>): Guest | null {
  if (reply.found !== true) return null
  const guestName = cleanGuestName(reply.nameOnCard)
  if (!guestName) return null
  const language = typeof reply.language === 'string' ? reply.language.trim().toLowerCase() : ''

  return { guestName, locale: isLocale(language) ? language : DEFAULT_LOCALE, elder: reply.elder === true }
}

/** Looks a short invite ID up in the guest-list tabs of the sheet (docs/rsvp-google-sheet). */
export async function lookupInviteId(id: string, config: SheetConfig, fetchImpl: typeof fetch = fetch): Promise<Guest | null> {
  if (!isInviteId(id)) return null
  const reply = await postToSheet({ type: 'invite-lookup', id }, config, 'invite', fetchImpl)

  return reply ? parseLookupReply(reply) : null
}

/**
 * The signed invite token for a short link, so the guest lands on the invitation exactly as through a full link.
 * Null when the ID is unknown or the site is not set up for it; the guest then sees the normal invitation.
 */
export async function inviteTokenForId(
  id: string,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  if (!isInviteId(id)) return null
  const config = readSheetConfig(env)
  const secret = readInviteSecret(env)
  if (!config || !secret) {
    logInviteProblem('short links need RSVP_SHEET_SCRIPT_URL, RSVP_SHEET_SECRET and INVITE_TOKEN_SECRET')

    return null
  }
  const guest = await lookupInviteId(id, config, fetchImpl)

  return guest ? signInviteToken(guest, secret) : null
}
