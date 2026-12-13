import type { Blessing } from '@/app/blessings/usecase'
import { REFRESH_MS } from '@/app/guest-photos/components/useWallPhotos'

export const JUST_SENT_KEY = 'blessings.justSent'
// The server's list is at most a minute old, and the page asks for it once a minute.
const CATCH_UP_MS = 2 * REFRESH_MS

type Sent = Blessing & { sentAt: number }

/** The blessings sent from this tab that the server's list may not have yet, newest first. */
export function readJustSent(): Sent[] {
  try {
    const sent = JSON.parse(window.sessionStorage.getItem(JUST_SENT_KEY) ?? '[]') as Sent[]

    return sent.filter(({ sentAt }) => Date.now() - sentAt < CATCH_UP_MS)
  } catch {
    return []
  }
}

/** Remembers a blessing, so it is still on the page if the guest reloads or comes back before the list catches up. */
export function rememberJustSent({ id }: Blessing) {
  try {
    window.sessionStorage.setItem(JUST_SENT_KEY, JSON.stringify([{ id, sentAt: Date.now() }, ...readJustSent()]))
  } catch {
    // Some private windows refuse storage. The blessing is saved; it only shows later after a reload.
  }
}
