'use server'

import { blessingsEnabled } from '@/app/blessings/flag'
import { sendBlessingToDrive, type SendBlessingResult } from '@/app/blessings/usecase'
import { readPhotoBytes } from '@/app/guest-photos/usecase'
import { readSheetConfig } from '@/libs/googleSheet'

export async function uploadBlessing(formData: FormData): Promise<SendBlessingResult> {
  const jpeg = await readPhotoBytes(formData.get('drawing'))
  if (!jpeg) return { ok: false, reason: 'invalid' }

  const config = readSheetConfig()
  if (!config || !blessingsEnabled()) return { ok: false, reason: 'unavailable' }

  const blessing = await sendBlessingToDrive(jpeg, config)

  return blessing ? { ok: true, blessing } : { ok: false, reason: 'unavailable' }
}
