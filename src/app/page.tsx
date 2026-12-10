import EnvelopeScene from '@/app/landing/components/EnvelopeScene'
import OverviewView from '@/app/overview/components/OverviewView'
import { readHiddenPages } from '@/components/navigation/navItems'
import { readInviteCookie } from '@/libs/inviteCookie'
import { readInvite, readInviteSecret } from '@/libs/inviteToken'
import { DEFAULT_LOCALE } from '@/locale/locales'

type HomeProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function Home({ searchParams }: HomeProps) {
  const { invite: token } = await searchParams
  const linkInvite = await readInvite(typeof token === 'string' ? token : undefined, readInviteSecret())
  const hiddenPages = readHiddenPages(process.env)

  if (linkInvite) {
    // A link made before links carried a language shows English, whatever the guest picked on an earlier visit.
    return (
      <EnvelopeScene
        guestName={linkInvite.guestName}
        inviteLocale={linkInvite.locale ?? DEFAULT_LOCALE}
        hiddenPages={hiddenPages}
      >
        <OverviewView guestName={linkInvite.guestName} />
      </EnvelopeScene>
    )
  }

  // A returning guest on the plain address is greeted from the invite this browser kept, in the language they use now.
  const keptInvite = await readInviteCookie()
  const guestName = keptInvite?.guestName ?? null

  return (
    <EnvelopeScene guestName={guestName} inviteLocale={null} hiddenPages={hiddenPages}>
      <OverviewView guestName={guestName} />
    </EnvelopeScene>
  )
}
