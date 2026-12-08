'use server'

import { guestPhotosEnabled } from '@/app/guest-photos/flag'
import { readNickname } from '@/app/guest-photos/nickname'
import { readPhotoBytes, sendPhotoToDrive, type UploadResult } from '@/app/guest-photos/usecase'
import { readSheetConfig } from '@/libs/googleSheet'

export async function uploadGuestPhoto(formData: FormData): Promise<UploadResult> {
  const nickname = readNickname(formData.get('nickname'))
  const bytes = await readPhotoBytes(formData.get('photo'))
  if (!nickname || !bytes) return { ok: false, reason: 'invalid' }

  const config = readSheetConfig()
  if (!config || !guestPhotosEnabled()) return { ok: false, reason: 'unavailable' }

  const saved = await sendPhotoToDrive(bytes, nickname, config)

  return saved ? { ok: true } : { ok: false, reason: 'unavailable' }
}
