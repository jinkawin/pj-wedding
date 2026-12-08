import { uploadGuestPhoto } from '@/app/guest-photos/actions'
import { MAX_PHOTO_BYTES } from '@/app/guest-photos/limits'
import type { UploadResult } from '@/app/guest-photos/usecase'

export const SNAP_ASPECT = 4 / 3

export type Encoding = { maxWidthPx: number; quality: number }

// Tried in order until the photo fits. A 1600×1200 photo usually fits at the first, around 300 KB.
export const ENCODINGS: readonly Encoding[] = [
  { maxWidthPx: 1600, quality: 0.85 },
  { maxWidthPx: 1600, quality: 0.7 },
  { maxWidthPx: 1280, quality: 0.7 },
  { maxWidthPx: 1024, quality: 0.6 },
]

export type Crop = { x: number; y: number; width: number; height: number }

/** The largest 4:3 area in the middle of a camera frame: what the 4:3 preview shows. */
export function centerCrop(frameWidth: number, frameHeight: number): Crop {
  if (frameWidth / frameHeight > SNAP_ASPECT) {
    const width = Math.round(frameHeight * SNAP_ASPECT)

    return { x: Math.round((frameWidth - width) / 2), y: 0, width, height: frameHeight }
  }
  const height = Math.round(frameWidth / SNAP_ASPECT)

  return { x: 0, y: Math.round((frameHeight - height) / 2), width: frameWidth, height }
}

/** The first encoding that fits under the server's limit, or null when even the smallest is too big. */
export async function encodeWithinLimit(encode: (encoding: Encoding) => Promise<Blob>): Promise<Blob | null> {
  for (const encoding of ENCODINGS) {
    const blob = await encode(encoding)
    if (blob.size <= MAX_PHOTO_BYTES) return blob
  }

  return null
}

function drawFrame(video: HTMLVideoElement, crop: Crop, mirror: boolean, { maxWidthPx, quality }: Encoding): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = Math.min(crop.width, maxWidthPx)
  canvas.height = Math.round(canvas.width / SNAP_ASPECT)
  const context = canvas.getContext('2d')
  if (context && mirror) {
    // A selfie is saved the way the guest saw it in the preview.
    context.translate(canvas.width, 0)
    context.scale(-1, 1)
  }
  context?.drawImage(video, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('could not encode JPEG'))), 'image/jpeg', quality),
  )
}

/** Takes the current camera frame as a 4:3 JPEG small enough to send, or null when the camera has no frame yet. */
export async function snapFrame(video: HTMLVideoElement, mirror: boolean): Promise<Blob | null> {
  if (!video.videoWidth || !video.videoHeight) return null
  const crop = centerCrop(video.videoWidth, video.videoHeight)
  try {
    return await encodeWithinLimit((encoding) => drawFrame(video, crop, mirror, encoding))
  } catch {
    return null
  }
}

/** Sends one snap to the couple's Drive inbox, saved as [nickname]_[time].jpg. */
export async function sendSnap(jpeg: Blob, nickname: string): Promise<UploadResult> {
  const formData = new FormData()
  formData.append('photo', jpeg, 'photo.jpg')
  formData.append('nickname', nickname)
  try {
    return await uploadGuestPhoto(formData)
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}
