import { describe, it, expect } from 'vitest'
import { NAV_ITEMS, readHiddenPages, visibleNavItems } from './navItems'

describe('readHiddenPages', () => {
  it('hides each page whose flag is "true", in any case and with spaces', () => {
    expect(
      readHiddenPages({
        DISABLE_PAGE_AGENDA: 'true',
        DISABLE_PAGE_GALLERY: ' TRUE ',
        DISABLE_PAGE_SEAT_MAP: 'True',
      }),
    ).toEqual(['/agenda', '/seating', '/gallery'])
  })

  it.each(['false', '', '1', 'yes', undefined])('keeps a page whose flag is %j', (value) => {
    expect(readHiddenPages({ DISABLE_PAGE_PHOTO_BOOTH: value })).toEqual([])
  })

  it('maps every flag to its page', () => {
    expect(
      readHiddenPages({
        DISABLE_PAGE_AGENDA: 'true',
        DISABLE_PAGE_SEAT_MAP: 'true',
        DISABLE_PAGE_GALLERY: 'true',
        DISABLE_PAGE_OUR_STORY: 'true',
        DISABLE_PAGE_PHOTO_BOOTH: 'true',
        DISABLE_PAGE_GUEST_PHOTOS: 'true',
        DISABLE_PAGE_BLESSINGS: 'true',
      }),
    ).toEqual(['/agenda', '/seating', '/gallery', '/about', '/photo-booth', '/guest-photos', '/blessings'])
  })

  it('never hides Home, Map, or RSVP', () => {
    const everyFlagOn = Object.fromEntries(NAV_ITEMS.map((item) => [item.disableFlag ?? '', 'true']))
    const hidden = readHiddenPages(everyFlagOn)
    for (const href of ['/overview', '/location', '/register']) expect(hidden).not.toContain(href)
  })
})

describe('visibleNavItems', () => {
  it('shows every page when nothing is hidden', () => {
    const { all, primary, more } = visibleNavItems([])
    expect(all).toEqual(NAV_ITEMS)
    expect(primary.map((item) => item.href)).toEqual(['/overview', '/agenda', '/location', '/register'])
    expect(more.map((item) => item.href)).toEqual(['/seating', '/gallery', '/about', '/photo-booth', '/guest-photos', '/blessings'])
  })

  it('assigns distinct icons to Gallery and Guest Photos', () => {
    const gallery = NAV_ITEMS.find((item) => item.href === '/gallery')
    const guestPhotos = NAV_ITEMS.find((item) => item.href === '/guest-photos')
    expect(guestPhotos?.icon).not.toBe(gallery?.icon)
  })

  it('leaves hidden pages out of every menu', () => {
    const { all, primary, more } = visibleNavItems(['/agenda', '/seating', '/gallery', '/about', '/photo-booth', '/guest-photos', '/blessings'])
    expect(all.map((item) => item.href)).toEqual(['/overview', '/location', '/register'])
    expect(primary.map((item) => item.href)).toEqual(['/overview', '/location', '/register'])
    expect(more).toEqual([])
  })
})
