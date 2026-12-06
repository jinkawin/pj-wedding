'use server'

import { isAdminPassword, logAdminProblem, parseInviteRequest, readAdminPassword, type InviteResult } from '@/app/admin/usecase'
import { readInviteSecret, signInviteToken } from '@/libs/inviteToken'

export async function createInviteToken(raw: unknown): Promise<InviteResult> {
  const request = parseInviteRequest(raw)
  if (!request) return { ok: false, reason: 'invalid' }

  const secret = readInviteSecret()
  const adminPassword = readAdminPassword()
  if (!secret || !adminPassword) {
    logAdminProblem('invite links are not set up: add INVITE_TOKEN_SECRET (32+ characters) and ADMIN_PASSWORD (docs/guest-invite-links)')

    return { ok: false, reason: 'unavailable' }
  }
  if (!isAdminPassword(request.password, adminPassword)) return { ok: false, reason: 'unauthorized' }

  return { ok: true, token: await signInviteToken(request.guestName, secret), guestName: request.guestName }
}
