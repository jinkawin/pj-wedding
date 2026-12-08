import { readHiddenPages } from '@/components/navigation/navItems'

export const GUEST_PHOTOS_HREF = '/guest-photos'

/**
 * Server-only. Off until ENABLE_PAGE_GUEST_PHOTOS is "true": a script deployed before the photo code treats a photo
 * request as an RSVP and adds an empty row, so nothing may reach the script before the new one is deployed.
 */
export const guestPhotosEnabled = (env: Record<string, string | undefined> = process.env) =>
  !readHiddenPages(env).includes(GUEST_PHOTOS_HREF)
