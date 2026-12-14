import type { GuestPhoto } from '@/app/guest-photos/usecase'
import { readSheetConfig, type SheetConfig } from '@/libs/googleSheet'

// Every open page asks once a minute; this keeps that from becoming one Apps Script run per guest.
const LIST_CACHE_MS = 60_000

type PhotoList = {
  isEnabled: () => boolean
  fetchList: (config: SheetConfig) => Promise<GuestPhoto[] | null>
}

/** A GET handler for one Drive folder's photos. When the script cannot be reached, guests keep the last list. */
export function photoListRoute({ isEnabled, fetchList }: PhotoList) {
  let cached: { at: number; photos: GuestPhoto[] } | null = null

  return async function GET() {
    const config = readSheetConfig()
    if (!config || !isEnabled()) return Response.json({ photos: [] })

    if (!cached || Date.now() - cached.at > LIST_CACHE_MS) {
      const photos = await fetchList(config)
      if (photos) cached = { at: Date.now(), photos }
    }

    return Response.json({ photos: cached?.photos ?? [] }, { headers: { 'Cache-Control': 'no-store' } })
  }
}
