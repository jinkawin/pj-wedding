export const NAV_ROUTES = [
  { path: '/overview', key: 'overview' },
  { path: '/agenda', key: 'agenda' },
  { path: '/seating', key: 'seating' },
  { path: '/gallery', key: 'gallery' },
  { path: '/location', key: 'location' },
  { path: '/about', key: 'about' },
  { path: '/register', key: 'register' },
  { path: '/photo-booth', key: 'photoBooth' },
  { path: '/guest-photos', key: 'guestPhotos' },
  { path: '/blessings', key: 'blessings' },
] as const

export const LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'th', label: 'ไทย' },
  { code: 'cn', label: '中文' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ne', label: 'नेपाली' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'lo', label: 'ລາວ' },
] as const
