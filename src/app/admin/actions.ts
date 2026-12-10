'use server'

import {
  fillGuestListLinks,
  isAdminPassword,
  logAdminProblem,
  parseFillLinksRequest,
  parseInviteBatchRequest,
  readAdminPassword,
  type FillLinksResult,
  type InviteBatchResult,
} from '@/app/admin/usecase'
import { readSheetConfig } from '@/libs/googleSheet'
import { readInviteSecret, signInviteToken } from '@/libs/inviteToken'

type Unlocked = { ok: true; secret: Uint8Array } | { ok: false; reason: 'unauthorized' | 'unavailable' }

/** The invite secret, once the admin password checks out. */
function unlock(password: string): Unlocked {
  const secret = readInviteSecret()
  const adminPassword = readAdminPassword()
  if (!secret || !adminPassword) {
    logAdminProblem('invite links are not set up: add INVITE_TOKEN_SECRET (32+ characters) and ADMIN_PASSWORD (docs/guest-invite-links)')

    return { ok: false, reason: 'unavailable' }
  }
  if (!isAdminPassword(password, adminPassword)) return { ok: false, reason: 'unauthorized' }

  return { ok: true, secret }
}

export async function createInviteTokens(raw: unknown): Promise<InviteBatchResult> {
  const request = parseInviteBatchRequest(raw)
  if (!request) return { ok: false, reason: 'invalid' }
  const access = unlock(request.password)
  if (!access.ok) return access

  const invites = await Promise.all(
    request.guests.map(async (guest) => ({ ...guest, token: await signInviteToken(guest, access.secret) })),
  )

  return { ok: true, invites }
}

export async function makeGuestListLinks(raw: unknown): Promise<FillLinksResult> {
  const request = parseFillLinksRequest(raw)
  if (!request) return { ok: false, reason: 'invalid' }
  const access = unlock(request.password)
  if (!access.ok) return access

  const sheet = readSheetConfig()
  if (!sheet) {
    logAdminProblem('the sheet is not set up: add RSVP_SHEET_SCRIPT_URL and RSVP_SHEET_SECRET (docs/rsvp-google-sheet)')

    return { ok: false, reason: 'unavailable' }
  }

  return await fillGuestListLinks(sheet)
}
