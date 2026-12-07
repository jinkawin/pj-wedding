import { NextResponse, type NextRequest } from 'next/server'
import { INVITE_COOKIE, INVITE_COOKIE_OPTIONS } from '@/libs/inviteCookie'
import { readInvite, readInviteSecret } from '@/libs/inviteToken'

/** Every visit through a valid invite link keeps its token, replacing any earlier guest's. Broken links change nothing. */
export async function proxy(request: NextRequest) {
  const response = NextResponse.next()
  const token = request.nextUrl.searchParams.get('invite')
  if (!token || !(await readInvite(token, readInviteSecret()))) return response

  response.cookies.set(INVITE_COOKIE, token, INVITE_COOKIE_OPTIONS)

  return response
}

export const config = { matcher: '/' }
