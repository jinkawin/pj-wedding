import { NextResponse, type NextRequest } from 'next/server'
import { INVITE_COOKIE, INVITE_COOKIE_OPTIONS } from '@/libs/inviteCookie'
import { readInvite, readInviteSecret } from '@/libs/inviteToken'

/** Every visit through a valid invite link keeps its token, replacing any earlier guest's. Broken links change nothing. */
export async function proxy(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('invite')
  if (!token || !(await readInvite(token, readInviteSecret()))) return NextResponse.next()

  // The page rendering this very request reads the new token too, so an elder link opens elder-friendly at once.
  request.cookies.set(INVITE_COOKIE, token)
  const response = NextResponse.next({ request: { headers: request.headers } })
  response.cookies.set(INVITE_COOKIE, token, INVITE_COOKIE_OPTIONS)

  return response
}

export const config = { matcher: '/' }
