'use client'

import { useState, type FormEvent } from 'react'
import Icon from '@/components/Icon'
import { MAX_NICKNAME_LENGTH } from '@/app/guest-photos/limits'
import { readNickname } from '@/app/guest-photos/nickname'
import { useTranslation } from '@/locale/I18nContext'

type Props = { initial: string | null; onSubmit: (nickname: string) => void }

/** Asks the guest's nickname, which names their photos in the Drive folder. */
export default function NicknameForm({ initial, onSubmit }: Props) {
  const { t } = useTranslation()
  const [value, setValue] = useState(initial ?? '')
  const nickname = readNickname(value)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (nickname) onSubmit(nickname)
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-sm flex-col items-center gap-3 text-center">
      <label htmlFor="guest-nickname" className="font-cormorant text-lg text-[#3B2A22]">
        {t('guestPhotos.nicknameLabel')}
      </label>
      <input
        id="guest-nickname"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={MAX_NICKNAME_LENGTH}
        autoComplete="nickname"
        enterKeyHint="go"
        className="min-h-[48px] w-full rounded-full border border-[#E0D8C8] bg-white px-5 text-center font-cormorant text-lg text-[#3B2A22] outline-none focus:border-[#C4714A]"
      />
      <p className="font-cormorant text-sm text-[#5C4033]/80">{t('guestPhotos.nicknameHint')}</p>
      <button
        type="submit"
        disabled={!nickname}
        className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[#C4714A] px-7 font-cormorant text-lg tracking-wide text-[#FAF4EB] shadow-md transition-colors hover:bg-[#A85E38] disabled:opacity-50"
      >
        <Icon name="camera" className="h-5 w-5" />
        {t('guestPhotos.openCamera')}
      </button>
    </form>
  )
}
