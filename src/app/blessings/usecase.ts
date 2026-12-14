import { parsePhotoList, type GuestPhoto } from '@/app/guest-photos/usecase'
import { postToSheet, type SheetConfig } from '@/libs/googleSheet'

/** One handwritten blessing: the Drive file holding its picture. */
export type Blessing = GuestPhoto

export type SendBlessingResult = { ok: true; blessing: Blessing } | { ok: false; reason: 'invalid' | 'unavailable' }

/**
 * Saves one drawing in the blessings folder through the Apps Script. Null when it was not saved, which includes a reply
 * without a file ID: that is how a script from before the blessing code answers.
 */
export async function sendBlessingToDrive(
  jpeg: Uint8Array,
  config: SheetConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<Blessing | null> {
  const reply = await postToSheet(
    { type: 'blessing-upload', image: Buffer.from(jpeg).toString('base64') },
    config,
    'blessings',
    fetchImpl,
  )

  return reply ? (parsePhotoList({ photos: [reply.id] })[0] ?? null) : null
}

/** Every blessing, newest first, or null when the script could not be asked, so a caller can keep the last list it had. */
export async function fetchBlessings(config: SheetConfig, fetchImpl: typeof fetch = fetch): Promise<Blessing[] | null> {
  const reply = await postToSheet({ type: 'blessing-list' }, config, 'blessings', fetchImpl)

  return reply ? parsePhotoList(reply) : null
}
