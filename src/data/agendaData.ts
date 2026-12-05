import { weddingConfig } from '@/configs/app'

export type AgendaEvent = {
  id: string
  time: string
  titleDefault: string
  descDefault: string
  location: string
  icon: string
  attire?: string
  highlight?: boolean
}

const VENUE = weddingConfig.location.venueName

// Placeholder afternoon schedule until the couple sends the real one.
export const AGENDA_EVENTS: AgendaEvent[] = [
  {
    id: 'arrival',
    time: '15:30 - 16:00',
    titleDefault: 'Guest Arrival & Welcome Drinks',
    descDefault: 'Arrive, sign the guestbook, and enjoy a welcome drink before the ceremony.',
    location: VENUE,
    icon: '🥂',
    attire: 'Semi-formal (Terracotta & Earth Tones)',
  },
  {
    id: 'ceremony',
    time: '16:00 - 16:45',
    titleDefault: 'Wedding Ceremony & Vows',
    descDefault: 'Parima & Jinkawin exchange vows and rings with family and friends.',
    location: VENUE,
    icon: '✨',
    highlight: true,
  },
  {
    id: 'photos',
    time: '16:45 - 17:30',
    titleDefault: 'Family & Group Photos',
    descDefault: 'Photos with the couple, family, and friends.',
    location: VENUE,
    icon: '📸',
  },
  {
    id: 'dinner',
    time: '17:30 - 19:00',
    titleDefault: 'Dinner Reception',
    descDefault: 'Dinner together to celebrate the newlyweds.',
    location: VENUE,
    icon: '🍽️',
  },
  {
    id: 'speeches',
    time: '19:00 - 19:30',
    titleDefault: 'Speeches & Cake Cutting',
    descDefault: 'Words from family and friends, followed by the cake cutting.',
    location: VENUE,
    icon: '🎂',
    highlight: true,
  },
  {
    id: 'party',
    time: '19:30 - 21:00',
    titleDefault: 'Party & Dancing',
    descDefault: 'Music, dancing, and celebrating into the evening.',
    location: VENUE,
    icon: '🎶',
  },
]
