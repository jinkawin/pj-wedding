import { MAX_PHOTO_BYTES } from '@/app/guest-photos/limits'
import { postToSheet, type SheetConfig } from '@/libs/googleSheet'

const MAX_UPLOADER_LENGTH = 100

// Drive file IDs are URL-safe base64-like strings.
const DRIVE_ID_PATTERN = /^[A-Za-z0-9_-]{10,128}$/

/** One photo the couple moved into the wall folder. */
export type GuestPhoto = { id: string }

export type UploadResult = { ok: true } | { ok: false; reason: 'invalid' | 'unavailable' }

const isJpeg = (bytes: Uint8Array) => bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff

/** The JPEG bytes the browser sent, or null. Anyone can call the action directly, so the bytes are checked, not the type. */
export async function readPhotoBytes(value: FormDataEntryValue | null): Promise<Uint8Array | null> {
  if (!(value instanceof Blob) || value.size === 0 || value.size > MAX_PHOTO_BYTES) return null
  const bytes = new Uint8Array(await value.arrayBuffer())

  return isJpeg(bytes) ? bytes : null
}

/** Sends one photo to the Apps Script, which saves it in the private inbox folder. */
export async function sendPhotoToDrive(
  bytes: Uint8Array,
  uploader: string,
  config: SheetConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const reply = await postToSheet(
    {
      type: 'photo-upload',
      image: Buffer.from(bytes).toString('base64'),
      uploader: uploader.trim().slice(0, MAX_UPLOADER_LENGTH),
    },
    config,
    'guest-photos',
    fetchImpl,
  )

  return reply !== null
}

/** The wall folder's photos as the Apps Script listed them, dropping anything that is not a Drive file ID. */
export function parsePhotoList(reply: Record<string, unknown>): GuestPhoto[] {
  if (!Array.isArray(reply.photos)) return []

  return reply.photos
    .filter((id): id is string => typeof id === 'string' && DRIVE_ID_PATTERN.test(id))
    .map((id) => ({ id }))
}

/** The approved photos, or null when the script could not be asked, so a caller can keep the last list it had. */
export async function fetchWallPhotos(config: SheetConfig, fetchImpl: typeof fetch = fetch): Promise<GuestPhoto[] | null> {
  const reply = await postToSheet({ type: 'photo-list' }, config, 'guest-photos', fetchImpl)

  return reply ? parsePhotoList(reply) : null
}
