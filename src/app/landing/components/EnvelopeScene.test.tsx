import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/locale/en/translations.json'
import th from '@/locale/th/translations.json'
import { weddingConfig } from '@/configs/app'
import { formatWeddingDateText } from '@/libs/weddingDateText'
import { flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'
import {
  OPENING_TIMELINE,
  CONFETTI_AFTER_OPEN_MS,
  REDUCED_MOTION_OPEN_AT,
  REDUCED_MOTION_REVEAL_MS,
  REVEAL_MS,
} from '@/app/landing/openingTimeline'
import { BackgroundMusicProvider } from '@/components/BackgroundMusic'
import { releaseMenus, useMenusHeld } from '@/components/navigation/menuHold'
import { CONFETTI_RUN_MS } from './Confetti'

let pathname = '/'
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))

const { default: EnvelopeScene } = await import('./EnvelopeScene')

function HeldProbe() {
  return <output data-testid="menu-held">{String(useMenusHeld('/'))}</output>
}

const OVERVIEW = <h1>Overview page</h1>

describe('EnvelopeScene', () => {
  let rendered: Rendered

  const $ = (selector: string) => rendered.container.querySelector(selector)
  const stage = () => $('[data-testid="envelope-stage"]') as HTMLElement | null
  const card = () => $('[data-testid="opening-card"]') as HTMLElement
  const cardLines = () => Array.from(card().querySelectorAll('p'), (line) => line.textContent)
  const page = () => $('[data-testid="overview-under-envelope"]') as HTMLElement
  const sealButton = (label = en.invitation.openAria) => $(`button[aria-label="${label}"]`) as HTMLButtonElement | null
  const flaps = () => rendered.container.querySelectorAll('[data-testid="envelope-flap"]')
  const skipButton = () =>
    Array.from(rendered.container.querySelectorAll('button')).find((button) => button.textContent === en.invitation.tapToSkip)
  const confetti = () => $('[data-testid="confetti"]')
  const menuHeld = () => $('[data-testid="menu-held"]')?.textContent

  const render = async (ui: React.ReactElement) => {
    rendered = renderWithI18n(
      <>
        {ui}
        <HeldProbe />
      </>,
    )
    await flush()
  }

  const tap = (element: HTMLElement) => act(() => element.click())
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

  const stubMedia = ({ reduce = false }) =>
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: reduce && query.includes('reduce'),
      media: query,
    }))

  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    pathname = '/'
    window.history.replaceState(null, '', '/')
    releaseMenus()
    vi.stubGlobal('scrollTo', vi.fn())
    stubMedia({})
  })

  afterEach(() => {
    rendered.unmount()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('starts sealed over the overview page, which waits out of reach of taps and screen readers', async () => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)

    expect(stage()!.dataset.phase).toBe('sealed')
    expect(sealButton()).not.toBeNull()
    expect(flaps()).toHaveLength(4)
    expect(page().textContent).toBe('Overview page')
    expect(page().hasAttribute('inert')).toBe(true)
    expect(page().getAttribute('aria-hidden')).toBe('true')
    expect(card().textContent).toBe('')
    expect(rendered.container.textContent).toContain(en.invitation.tapToOpen)
    expect(menuHeld()).toBe('false')
  })

  it('breaking the seal moves to /overview, holds the menus back and starts the card', async () => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)

    const { dateText, timeText } = formatWeddingDateText(new Date(weddingConfig.weddingDate), 'en')

    tap(sealButton()!)

    expect(stage()!.dataset.phase).toBe('opening')
    expect(window.location.pathname).toBe('/overview')
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
    expect(menuHeld()).toBe('true')
    expect(page().hasAttribute('inert')).toBe(true)
    expect(card().getAttribute('aria-hidden')).toBe('true')
    expect(cardLines()).toEqual([
      'You’re',
      'cordially',
      'invited',
      'We’re getting married',
      'Parima',
      '&',
      'Jinkawin',
      dateText,
      timeText,
    ])
  })

  it('greets the guest of an invite on the card, not on the sealed envelope', async () => {
    await render(<EnvelopeScene guestName="Khun Somchai">{OVERVIEW}</EnvelopeScene>)
    expect(rendered.container.textContent).not.toContain('Khun Somchai')

    tap(sealButton()!)

    expect(cardLines()[0]).toBe('Dear Khun Somchai')
  })

  it('clears the flaps away, tells its story, then fades into the live page', async () => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)
    tap(sealButton()!)

    await wait(OPENING_TIMELINE.tellingAt)
    expect(stage()!.dataset.phase).toBe('telling')
    expect(flaps()).toHaveLength(0)
    expect(sealButton()).toBeNull()
    expect(document.activeElement).toBe(skipButton())

    await wait(OPENING_TIMELINE.openAt - OPENING_TIMELINE.tellingAt - 1)
    expect(stage()!.dataset.phase).toBe('telling')
    expect(page().hasAttribute('inert')).toBe(true)

    await wait(1)
    expect(stage()!.dataset.phase).toBe('open')
    expect(page().hasAttribute('inert')).toBe(false)
    expect(page().hasAttribute('aria-hidden')).toBe(false)
    expect(document.activeElement).toBe(page())

    await wait(REVEAL_MS)
    expect(stage()).toBeNull()
    expect(rendered.container.textContent).toBe('Overview pagetrue')
  })

  it('drops confetti over the page as it shows, until the last piece lands', async () => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)
    tap(sealButton()!)
    await wait(OPENING_TIMELINE.tellingAt)
    expect(confetti()).toBeNull()

    await wait(OPENING_TIMELINE.openAt - OPENING_TIMELINE.tellingAt)
    expect(confetti()).not.toBeNull()
    await wait(REVEAL_MS)
    expect(confetti()).not.toBeNull()

    await wait(CONFETTI_AFTER_OPEN_MS + CONFETTI_RUN_MS - REVEAL_MS)
    expect(confetti()).toBeNull()
  })

  it('opens from a tap anywhere on the envelope, and a double tap does not skip the story', async () => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)

    tap(stage()!)
    tap(stage()!)
    expect(stage()!.dataset.phase).toBe('opening')

    await wait(OPENING_TIMELINE.tellingAt)
    expect(stage()!.dataset.phase).toBe('telling')
  })

  it.each([
    ['the skip button', () => skipButton()!],
    ['a tap anywhere on the card', () => stage()!],
  ])('skips ahead to the page from %s', async (_name, target) => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)
    tap(sealButton()!)
    await wait(OPENING_TIMELINE.tellingAt)

    tap(target())

    expect(stage()!.dataset.phase).toBe('open')
    expect(page().hasAttribute('inert')).toBe(false)
    await wait(REVEAL_MS)
    expect(stage()).toBeNull()
  })

  it('with reduced motion, skips the story and the confetti and is ready almost at once', async () => {
    stubMedia({ reduce: true })
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)

    tap(sealButton()!)
    expect(card().textContent).toBe('')

    await wait(REDUCED_MOTION_OPEN_AT)
    expect(stage()!.dataset.phase).toBe('open')
    await wait(REDUCED_MOTION_REVEAL_MS)
    expect(stage()).toBeNull()
    expect(confetti()).toBeNull()
  })

  it('coming back to the page once it reads /overview shows the page without the envelope', async () => {
    pathname = '/overview'
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)

    expect(stage()).toBeNull()
    expect(page().hasAttribute('inert')).toBe(false)
    expect(menuHeld()).toBe('false')
  })

  it('shows a floating mute button during the envelope that toggles mute without opening the seal', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.reject(new DOMException('blocked')))
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    sessionStorage.clear()
    await render(
      <BackgroundMusicProvider>
        <EnvelopeScene>{OVERVIEW}</EnvelopeScene>
      </BackgroundMusicProvider>,
    )

    const muteBtn = $(`button[aria-label="${en.music.mute}"]`) as HTMLButtonElement | null
    expect(muteBtn).not.toBeNull()
    tap(muteBtn!)

    expect(stage()!.dataset.phase).toBe('sealed')
    expect($(`button[aria-label="${en.music.unmute}"]`)).not.toBeNull()
  })

  it("speaks the invite's language on the envelope before it is opened", async () => {
    await render(
      <EnvelopeScene guestName="คุณนก" inviteLocale="th">
        {OVERVIEW}
      </EnvelopeScene>,
    )

    expect(sealButton(th.invitation.openAria)).not.toBeNull()
    expect(rendered.container.textContent).toContain(th.invitation.tapToOpen)

    tap(sealButton(th.invitation.openAria)!)
    expect(cardLines()[0]).toBe(th.invitation.dear.replace('{{name}}', 'คุณนก'))
    expect(cardLines()[1]).toBe('ขอเรียนเชิญ')
  })
})
