import RegisterForm from '@/app/register/components/RegisterForm'
import { readHiddenPages } from '@/components/navigation/navItems'
import { readInviteCookie } from '@/libs/inviteCookie'

export default async function RegisterPage() {
  const invite = await readInviteCookie()
  const hiddenPages = readHiddenPages(process.env)

  return (
    <RegisterForm
      initialName={invite?.guestName ?? ''}
      showBlessings={!hiddenPages.includes('/blessings')}
    />
  )
}
