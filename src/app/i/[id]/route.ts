import { NextResponse, type NextRequest } from 'next/server'
import { inviteTokenForId } from '@/libs/inviteLookup'

/** A short invite link (/i/<id>) opens the invitation as its guest's full link would; an unknown ID opens it plainly. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const token = await inviteTokenForId(id)

  const invitation = request.nextUrl.clone()
  invitation.pathname = '/'
  invitation.search = ''
  if (token) invitation.searchParams.set('invite', token)

  return NextResponse.redirect(invitation)
}
