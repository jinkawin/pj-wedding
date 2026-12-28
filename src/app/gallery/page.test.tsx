import { act } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { GALLERY_ITEMS } from '@/data/galleryData'
import { GALLERY_DETAILS, localize } from '@/data/galleryDetails'
import { formatMonthYear } from '@/libs/monthYearText'
import en from '@/locale/en/translations.json'
import { flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'

const { default: GalleryPage } = await import('./page')

const titleOf = (index: number) => {
  const item = GALLERY_ITEMS[index]
  const details = GALLERY_DETAILS[item.id]

  return details ? localize(details.title, 'en') : formatMonthYear(item.year, item.month, 'en')
}

const dispatchTouch = (el: Element, type: 'touchstart' | 'touchend', x: number, y: number) => {
  const event = new Event(type, { bubbles: true, cancelable: true })
  const touchList = [{ clientX: x, clientY: y }]
  Object.defineProperty(event, type === 'touchstart' ? 'touches' : 'changedTouches', {
    value: touchList,
  })
  act(() => {
    el.dispatchEvent(event)
  })
}

describe('GalleryPage', () => {
  let rendered: Rendered

  const firstTitle = titleOf(0)
  const secondTitle = titleOf(1)
  const lastTitle = titleOf(GALLERY_ITEMS.length - 1)

  afterEach(() => {
    rendered.unmount()
  })

  it('uses semantic buttons inside h3 headings and restores focus when lightbox closes', async () => {
    rendered = renderWithI18n(<GalleryPage />)
    await flush()

    const firstTrigger = rendered.container.querySelector('article h3 button') as HTMLButtonElement
    expect(firstTrigger).not.toBeNull()
    expect(firstTrigger.textContent).toBe(firstTitle)

    firstTrigger.focus()
    act(() => firstTrigger.click())
    await flush()

    const dialog = rendered.container.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog).not.toBeNull()
    const closeBtn = dialog.querySelector(`button[aria-label="${en.gallery.close}"]`) as HTMLButtonElement
    expect(document.activeElement).toBe(closeBtn)

    // Focus trap cycles from last button back to first button on Tab
    const buttons = Array.from(dialog.querySelectorAll('button'))
    const lastBtn = buttons[buttons.length - 1]
    lastBtn.focus()
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    })
    expect(document.activeElement).toBe(buttons[0])

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    await flush()

    expect(rendered.container.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(firstTrigger)
  })

  it('supports horizontal touch swipe gestures inside the lightbox', async () => {
    rendered = renderWithI18n(<GalleryPage />)
    await flush()

    act(() => (rendered.container.querySelector('article h3 button') as HTMLButtonElement).click())
    await flush()

    const dialog = rendered.container.querySelector('[role="dialog"]') as HTMLElement
    const card = dialog.querySelector('.touch-pan-y') as HTMLElement

    // Swipe left -> next photo
    dispatchTouch(card, 'touchstart', 260, 200)
    dispatchTouch(card, 'touchend', 120, 205)
    expect(dialog.querySelector('h2')?.textContent).toBe(secondTitle)

    // Swipe right -> back to first
    dispatchTouch(card, 'touchstart', 100, 200)
    dispatchTouch(card, 'touchend', 240, 205)
    expect(dialog.querySelector('h2')?.textContent).toBe(firstTitle)

    // Swipe right again -> wrap to last
    dispatchTouch(card, 'touchstart', 100, 200)
    dispatchTouch(card, 'touchend', 240, 200)
    expect(dialog.querySelector('h2')?.textContent).toBe(lastTitle)
  })
})
