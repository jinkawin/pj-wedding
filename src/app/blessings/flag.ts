import { readHiddenPages } from '@/components/navigation/navItems'

export const BLESSINGS_HREF = '/blessings'

/**
 * Server-only. Keep DISABLE_PAGE_BLESSINGS "true" until the blessing part of docs/rsvp-google-sheet/Code.gs is deployed:
 * an older script treats a blessing request as an RSVP and adds an empty row.
 */
export const blessingsEnabled = (env: Record<string, string | undefined> = process.env) =>
  !readHiddenPages(env).includes(BLESSINGS_HREF)
