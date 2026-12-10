import type { IconName } from '@/components/Icon'

/** Env vars that hide a page when set to "true". Read on the server only: the browser never sees them. */
export type PageFlag =
  | 'DISABLE_PAGE_AGENDA'
  | 'DISABLE_PAGE_SEAT_MAP'
  | 'DISABLE_PAGE_GALLERY'
  | 'DISABLE_PAGE_OUR_STORY'
  | 'DISABLE_PAGE_PHOTO_BOOTH'

/** Env vars that show a page only when set to "true", for a page that needs setting up before guests see it. */
export type EnablePageFlag = 'ENABLE_PAGE_GUEST_PHOTOS'

export type NavItem = {
  key: string
  href: string
  icon: IconName
  tier: 'primary' | 'more'
  disableFlag?: PageFlag
  enableFlag?: EnablePageFlag
}

/** The site's home page, where the invitation card leads. */
export const OVERVIEW_PATH = '/overview'

export const NAV_ITEMS: NavItem[] = [
  { key: 'nav.home', href: OVERVIEW_PATH, icon: 'home', tier: 'primary' },
  { key: 'nav.schedule', href: '/agenda', icon: 'schedule', tier: 'primary', disableFlag: 'DISABLE_PAGE_AGENDA' },
  { key: 'nav.rsvp', href: '/register', icon: 'rsvp', tier: 'primary' },
  { key: 'nav.seating', href: '/seating', icon: 'seating', tier: 'more', disableFlag: 'DISABLE_PAGE_SEAT_MAP' },
  { key: 'nav.gallery', href: '/gallery', icon: 'gallery', tier: 'more', disableFlag: 'DISABLE_PAGE_GALLERY' },
  { key: 'nav.story', href: '/about', icon: 'story', tier: 'more', disableFlag: 'DISABLE_PAGE_OUR_STORY' },
  { key: 'nav.photoBooth', href: '/photo-booth', icon: 'camera', tier: 'more', disableFlag: 'DISABLE_PAGE_PHOTO_BOOTH' },
  { key: 'nav.guestPhotos', href: '/guest-photos', icon: 'gallery', tier: 'more', enableFlag: 'ENABLE_PAGE_GUEST_PHOTOS' },
]

const isTrue = (value: string | undefined) => value?.trim().toLowerCase() === 'true'

/** The hrefs of pages whose disable flag is "true", or whose enable flag is not (any case, spaces ignored). */
export function readHiddenPages(env: Record<string, string | undefined>): string[] {
  return NAV_ITEMS.filter(
    (item) => (item.disableFlag && isTrue(env[item.disableFlag])) || (item.enableFlag && !isTrue(env[item.enableFlag])),
  ).map((item) => item.href)
}

export function visibleNavItems(hiddenPages: readonly string[]) {
  const all = NAV_ITEMS.filter((item) => !hiddenPages.includes(item.href))

  return {
    all,
    primary: all.filter((item) => item.tier === 'primary'),
    more: all.filter((item) => item.tier === 'more'),
  }
}

const PAGES_WITHOUT_NAVIGATION = ['/', '/admin']

export const showsNavigation = (pathname: string) => !PAGES_WITHOUT_NAVIGATION.includes(pathname)
