import EnvelopeScene from '@/app/landing/components/EnvelopeScene'
import { readInvite, readInviteSecret } from '@/libs/inviteToken'
import { DEFAULT_LOCALE } from '@/locale/locales'

type HomeProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function Home({ searchParams }: HomeProps) {
  const { invite: token } = await searchParams
  const invite = await readInvite(typeof token === 'string' ? token : undefined, readInviteSecret())

  // A link made before links carried a language shows English, whatever the guest picked on an earlier visit.
  return (
    <EnvelopeScene
      guestName={invite?.guestName ?? null}
      inviteLocale={invite ? (invite.locale ?? DEFAULT_LOCALE) : null}
    />
  )
}
