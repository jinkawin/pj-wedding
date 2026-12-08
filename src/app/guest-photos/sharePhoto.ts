import { uploadGuestPhoto } from '@/app/guest-photos/actions'
import { MAX_PHOTO_BYTES } from '@/app/guest-photos/limits'
import type { UploadResult } from '@/app/guest-photos/usecase'

export type Encoding = { maxEdgePx: number; quality: number }

// Tried in order until the photo fits. Most photos fit at the first, around 300 KB: sharp on a phone or a TV.
export const ENCODINGS: readonly Encoding[] = [
  { maxEdgePx: 1600, quality: 0.85 },
  { maxEdgePx: 1600, quality: 0.7 },
  { maxEdgePx: 1280, quality: 0.7 },
  { maxEdgePx: 1024, quality: 0.6 },
]

/** The first encoding that fits under the server's limit, or null when even the smallest is too big. */
export async function encodeWithinLimit(encode: (encoding: Encoding) => Promise<Blob>): Promise<Blob | null> {
  for (const encoding of ENCODINGS) {
    const blob = await encode(encoding)
    if (blob.size <= MAX_PHOTO_BYTES) return blob
  }

  return null
}

/** Redraws a decoded image as a JPEG no longer than maxEdgePx on its long side. */
function drawAsJpeg(bitmap: ImageBitmap, { maxEdgePx, quality }: Encoding): Promise<Blob> {
  const scale = Math.min(1, maxEdgePx / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('could not encode JPEG'))), 'image/jpeg', quality),
  )
}

async function shrinkToJpeg(source: Blob): Promise<Blob | null> {
  const bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' })
  try {
    return await encodeWithinLimit((encoding) => drawAsJpeg(bitmap, encoding))
  } finally {
    bitmap.close()
  }
}

/** Shrinks one photo in the browser and sends it to the couple's Drive inbox. */
export async function shareGuestPhoto(source: Blob): Promise<UploadResult> {
  let jpeg: Blob | null
  try {
    jpeg = await shrinkToJpeg(source)
  } catch {
    // The browser could not open it, such as a HEIC photo outside Safari.
    jpeg = null
  }
  if (!jpeg) return { ok: false, reason: 'invalid' }

  const formData = new FormData()
  formData.append('photo', jpeg, 'photo.jpg')
  try {
    return await uploadGuestPhoto(formData)
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}
