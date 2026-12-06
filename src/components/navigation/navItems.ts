import type { IconName } from '@/components/Icon'

export type NavItem = { key: string; href: string; icon: IconName; tier: 'primary' | 'more' }

export const NAV_ITEMS: NavItem[] = [
  { key: 'nav.home', href: '/overview', icon: 'home', tier: 'primary' },
  { key: 'nav.schedule', href: '/agenda', icon: 'schedule', tier: 'primary' },
  { key: 'nav.map', href: '/location', icon: 'map', tier: 'primary' },
  { key: 'nav.rsvp', href: '/register', icon: 'rsvp', tier: 'primary' },
  { key: 'nav.seating', href: '/seating', icon: 'seating', tier: 'more' },
  { key: 'nav.gallery', href: '/gallery', icon: 'gallery', tier: 'more' },
  { key: 'nav.story', href: '/about', icon: 'story', tier: 'more' },
  { key: 'nav.photoBooth', href: '/photo-booth', icon: 'camera', tier: 'more' },
]

export const PRIMARY_NAV_ITEMS = NAV_ITEMS.filter((item) => item.tier === 'primary')
export const MORE_NAV_ITEMS = NAV_ITEMS.filter((item) => item.tier === 'more')

const PAGES_WITHOUT_NAVIGATION = ['/', '/admin']

export const showsNavigation = (pathname: string) => !PAGES_WITHOUT_NAVIGATION.includes(pathname)
