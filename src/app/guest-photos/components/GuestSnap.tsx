'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'
import NicknameForm from '@/app/guest-photos/components/NicknameForm'
import SnapCamera from '@/app/guest-photos/components/SnapCamera'
import { useDeviceValue } from '@/app/guest-photos/components/useDeviceValue'
import { MAX_SNAPS_PER_DEVICE } from '@/app/guest-photos/limits'
import { useTranslation } from '@/locale/I18nContext'

export const NICKNAME_KEY = 'guestPhotos.nickname'
export const SENT_COUNT_KEY = 'guestPhotos.sentCount'

/** Nickname first, then the camera. Both the name and how many photos this phone sent are kept for the next visit. */
export default function GuestSnap() {
  const { t } = useTranslation()
  const [nickname, setNickname] = useDeviceValue(NICKNAME_KEY)
  const [sentCount, setSentCount] = useDeviceValue(SENT_COUNT_KEY)
  const [isRenaming, setIsRenaming] = useState(false)
  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const sent = Number(sentCount) || 0
  const snapsLeft = Math.max(0, MAX_SNAPS_PER_DEVICE - sent)

  if (!nickname || isRenaming) {
    return (
      <NicknameForm
        initial={nickname}
        onSubmit={(name) => {
          setNickname(name)
          setIsRenaming(false)
          setIsCameraOpen(snapsLeft > 0)
        }}
      />
    )
  }

  return (
    <div className="flex w-full flex-col items-center gap-4 text-center">
      <p className="font-cormorant text-base text-[#5C4033]">
        {t('guestPhotos.snappingAs', { name: nickname })}{' '}
        <button type="button" onClick={() => setIsRenaming(true)} className="underline underline-offset-4 hover:text-[#C4714A]">
          {t('guestPhotos.changeName')}
        </button>
      </p>

      {isCameraOpen && <SnapCamera nickname={nickname} snapsLeft={snapsLeft} onSent={() => setSentCount(String(sent + 1))} />}
      {!isCameraOpen && snapsLeft > 0 && (
        <button
          type="button"
          onClick={() => setIsCameraOpen(true)}
          className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[#C4714A] px-7 font-cormorant text-lg tracking-wide text-[#FAF4EB] shadow-md transition-colors hover:bg-[#A85E38]"
        >
          <Icon name="camera" className="h-5 w-5" />
          {t('guestPhotos.openCamera')}
        </button>
      )}

      <p className="font-cormorant text-sm text-[#5C4033]/80">
        {snapsLeft > 0 ? t('guestPhotos.snapsLeft', { count: snapsLeft }) : t('guestPhotos.limitReached', { count: MAX_SNAPS_PER_DEVICE })}
      </p>
    </div>
  )
}
