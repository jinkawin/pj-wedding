import OverviewView from './components/OverviewView'
import DirectEntryConfetti from './components/DirectEntryConfetti'
import { readInviteCookie } from '@/libs/inviteCookie'

export default async function OverviewPage() {
  const invite = await readInviteCookie()

  return (
    <>
      <OverviewView guestName={invite?.guestName ?? null} />
      <DirectEntryConfetti />
    </>
  )
}
