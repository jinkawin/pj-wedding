import { uploadBlessing } from '@/app/blessings/actions'
import type { SendBlessingResult } from '@/app/blessings/usecase'

const JPEG_QUALITY = 0.85

/** The page as a JPEG: around 100 KB, far below what the server accepts. Null when the browser cannot make one. */
export const pageToJpeg = (canvas: HTMLCanvasElement): Promise<Blob | null> =>
  new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))

/** Saves one drawing in the couple's Drive folder. */
export async function sendBlessing(jpeg: Blob): Promise<SendBlessingResult> {
  const formData = new FormData()
  formData.append('drawing', jpeg, 'blessing.jpg')
  try {
    return await uploadBlessing(formData)
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}
