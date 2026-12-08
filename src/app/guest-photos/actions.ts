'use server'

import { guestPhotosEnabled } from '@/app/guest-photos/flag'
import { readPhotoBytes, sendPhotoToDrive, type UploadResult } from '@/app/guest-photos/usecase'
import { readSheetConfig } from '@/libs/googleSheet'
import { readInviteCookie } from '@/libs/inviteCookie'

export async function uploadGuestPhoto(formData: FormData): Promise<UploadResult> {
  const bytes = await readPhotoBytes(formData.get('photo'))
  if (!bytes) return { ok: false, reason: 'invalid' }

  const config = readSheetConfig()
  if (!config || !guestPhotosEnabled()) return { ok: false, reason: 'unavailable' }

  const invite = await readInviteCookie()
  const saved = await sendPhotoToDrive(bytes, invite?.guestName ?? 'Guest', config)

  return saved ? { ok: true } : { ok: false, reason: 'unavailable' }
}
