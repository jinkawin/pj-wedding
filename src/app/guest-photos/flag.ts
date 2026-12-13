import { readHiddenPages } from '@/components/navigation/navItems'

export const GUEST_PHOTOS_HREF = '/guest-photos'

/**
 * Server-only. Keep DISABLE_PAGE_GUEST_PHOTOS "true" until the photo part of docs/rsvp-google-sheet/Code.gs is deployed:
 * an older script treats a photo request as an RSVP and adds an empty row.
 */
export const guestPhotosEnabled = (env: Record<string, string | undefined> = process.env) =>
  !readHiddenPages(env).includes(GUEST_PHOTOS_HREF)
