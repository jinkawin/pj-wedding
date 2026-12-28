import type { ReactNode } from 'react'

export type IconName =
  | 'home'
  | 'schedule'
  | 'map'
  | 'rsvp'
  | 'seating'
  | 'gallery'
  | 'guestPhotos'
  | 'story'
  | 'camera'
  | 'pen'
  | 'more'
  | 'close'
  | 'calendar'
  | 'chat'
  | 'phone'
  | 'directions'
  | 'chevron'
  | 'external'
  | 'sound'
  | 'soundOff'
  | 'sparkles'
  | 'star'
  | 'list'
  | 'crown'
  | 'door'
  | 'info'
  | 'copy'
  | 'check'
  | 'search'
  | 'refreshment'
  | 'gift'
  | 'car'
  | 'compass'

const GLYPHS: Record<IconName, ReactNode> = {
  home: <path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5" />,
  schedule: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  map: (
    <>
      <path d="M12 21s-6.5-5.8-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 15.2 12 21 12 21Z" />
      <circle cx="12" cy="9.8" r="2.3" />
    </>
  ),
  rsvp: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </>
  ),
  seating: (
    <>
      <path d="M7 11V5.5A1.5 1.5 0 0 1 8.5 4h7A1.5 1.5 0 0 1 17 5.5V11" />
      <rect x="5" y="11" width="14" height="4" rx="1" />
      <path d="M7 15v5M17 15v5" />
    </>
  ),
  gallery: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="15.5" cy="9.5" r="1.5" />
      <path d="m3.5 16.5 5-5 4 4 2.5-2.5 5.5 5.5" />
    </>
  ),
  story: (
    <path d="M12 20s-7.5-4.6-8.8-9.6C2.3 6.9 4.7 4 8 4.5c1.8.3 3.1 1.6 4 3 .9-1.4 2.2-2.7 4-3 3.3-.5 5.7 2.4 4.8 5.9C19.5 15.4 12 20 12 20Z" />
  ),
  camera: (
    <>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.6-2.2h4.8L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9Z" />
      <circle cx="12" cy="12.8" r="3.3" />
    </>
  ),
  pen: <path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19 4 20ZM14.5 6l3.5 3.5" />,
  more: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </>
  ),
  chat: <path d="M12 4C7 4 3 7.1 3 11c0 3.4 3 6.2 7 6.8V21l3.6-3.1c4.2-.6 7.4-3.5 7.4-6.9 0-3.9-4-7-9-7Z" />,
  phone: (
    <path d="M6.5 3.5h3l1.5 4.5-2 1.3a11 11 0 0 0 5.7 5.7l1.3-2 4.5 1.5v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z" />
  ),
  directions: <path d="m3.5 11 17-7.5L13 20.5l-2-7.5-7.5-2Z" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  external: <path d="M8 16 16 8M9.5 8H16v6.5" />,
  sound: <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />,
  soundOff: <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5ZM16 9.5l5 5M21 9.5l-5 5" />,
  guestPhotos: (
    <>
      <rect x="7" y="4" width="14" height="12" rx="2" />
      <path d="M17 16v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2" />
      <circle cx="15.5" cy="8.5" r="1.3" />
      <path d="m7.5 13.5 3.5-3.5 3 3 2-2 4.5 4.5" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
      <path d="M19 16v3M17.5 17.5h3" />
    </>
  ),
  star: <path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.7 6.8 19.5l1-5.8-4.3-4.1 5.9-.8L12 3.5Z" />,
  list: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="5" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="18" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  crown: <path d="M3.5 18 5 7l4.5 4.5L12 5l2.5 6.5L19 7l1.5 11H3.5Z" />,
  door: (
    <>
      <path d="M6 20V5a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 5v15" />
      <path d="M3 20h18" />
      <circle cx="14.5" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5" />
      <circle cx="12" cy="7.8" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  refreshment: (
    <>
      <path d="M5 8h11v6a5.5 5.5 0 0 1-11 0V8Z" />
      <path d="M16 9.5h1.5a2.5 2.5 0 0 1 0 5H16" />
      <path d="M8.5 3.5v2M12.5 3.5v2" />
    </>
  ),
  gift: (
    <>
      <rect x="4" y="10" width="16" height="10" rx="1.5" />
      <path d="M3 7h18v3H3zM12 7v13M12 7c-1.5-3-5-3-5-1s3.5 1 5 1Zm0 0c1.5-3 5-3 5-1s-3.5 1-5 1Z" />
    </>
  ),
  car: (
    <>
      <path d="M4 13.5 6 8a2 2 0 0 1 1.9-1.3h8.2A2 2 0 0 1 18 8l2 5.5v4.5a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H7v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4.5Z" />
      <path d="M4.5 12.5h15" />
      <circle cx="7.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2.2 5.2-5.2 2.2 2.2-5.2 5.2-2.2Z" />
    </>
  ),
}

type IconProps = { name: IconName; className?: string }

export default function Icon({ name, className = 'h-6 w-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {GLYPHS[name]}
    </svg>
  )
}
