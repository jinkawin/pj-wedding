import { cookies } from 'next/headers'
import { weddingConfig } from '@/configs/app'
import { readInvite, readInviteSecret, type Invite } from '@/libs/inviteToken'

/** Keeps the token of the last invite link a guest opened, so pages after the landing page can still greet them. */
export const INVITE_COOKIE = 'pj_wedding_invite'

const KEEP_AFTER_WEDDING_MS = 31 * 24 * 60 * 60 * 1000

/** Only the server reads it; it lasts until a month after the wedding. */
export const INVITE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  expires: new Date(Date.parse(weddingConfig.weddingDate) + KEEP_AFTER_WEDDING_MS),
} as const

/** The guest whose invite this browser kept, checked against the secret like a link, or null. */
export async function readInviteCookie(): Promise<Invite | null> {
  return readInvite((await cookies()).get(INVITE_COOKIE)?.value, readInviteSecret())
}
