import EnvelopeScene from '@/app/landing/components/EnvelopeScene'
import { readGuestName, readInviteSecret } from '@/libs/inviteToken'

type HomeProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function Home({ searchParams }: HomeProps) {
  const { invite } = await searchParams
  const guestName = await readGuestName(typeof invite === 'string' ? invite : undefined, readInviteSecret())

  return <EnvelopeScene guestName={guestName} />
}
