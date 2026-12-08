import { guestPhotosEnabled } from '@/app/guest-photos/flag'
import { fetchWallPhotos, type GuestPhoto } from '@/app/guest-photos/usecase'
import { readSheetConfig } from '@/libs/googleSheet'

// Every open wall asks once a minute; this keeps that from becoming one Apps Script run per guest.
const WALL_CACHE_MS = 60_000
let cached: { at: number; photos: GuestPhoto[] } | null = null

/** The approved guest photos. When the script cannot be reached, walls keep the last list instead of going blank. */
export async function GET() {
  const config = readSheetConfig()
  if (!config || !guestPhotosEnabled()) return Response.json({ photos: [] })

  if (!cached || Date.now() - cached.at > WALL_CACHE_MS) {
    const photos = await fetchWallPhotos(config)
    if (photos) cached = { at: Date.now(), photos }
  }

  return Response.json({ photos: cached?.photos ?? [] }, { headers: { 'Cache-Control': 'no-store' } })
}
