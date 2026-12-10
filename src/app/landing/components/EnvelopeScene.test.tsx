import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/locale/en/translations.json'
import th from '@/locale/th/translations.json'
import { buttonNamed, flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'
import { OPENING_TIMELINE, REDUCED_MOTION_OPEN_AT, REDUCED_MOTION_REVEAL_FADE_MS, REVEAL_FADE_MS } from '@/app/landing/openingTimeline'
import { releaseMenus, useMenusHeld } from '@/components/navigation/menuHold'
import { PETALS_RUN_MS } from './Petals'

let pathname = '/'
const push = vi.fn()
vi.mock('next/navigation', () => ({ usePathname: () => pathname, useRouter: () => ({ push }) }))
vi.mock('@/components/navigation/Navbar', () => ({ default: () => <header data-testid="card-menu-bar" /> }))

const { default: EnvelopeScene } = await import('./EnvelopeScene')

function HeldProbe() {
  return <output data-testid="menu-held">{String(useMenusHeld('/'))}</output>
}

const OVERVIEW = <h1>Overview page</h1>

describe('EnvelopeScene', () => {
  let rendered: Rendered

  const $ = (selector: string) => rendered.container.querySelector(selector)
  const stage = () => $('[data-testid="envelope-stage"]') as HTMLElement | null
  const card = () => $('[data-testid="invitation-card"]') as HTMLElement
  const page = () => $('[data-testid="overview-under-envelope"]') as HTMLElement
  const sealButton = (label = en.invitation.openAria) => $(`button[aria-label="${label}"]`) as HTMLButtonElement | null
  const flaps = () => rendered.container.querySelectorAll('[data-testid="envelope-flap"]')
  // The flaps are drawn bottom, top, left, right.
  const bottomFlap = () => flaps()[0]
  const topFlap = () => flaps()[1]
  const petals = () => $('[data-testid="petals"]')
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

  const stubMedia = ({ reduce = false, desktop = false }) =>
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: (reduce && query.includes('reduce')) || (desktop && query.includes('min-width')),
      media: query,
    }))

  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    pathname = '/'
    window.history.replaceState(null, '', '/')
    releaseMenus()
    push.mockReset()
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
    expect(rendered.container.textContent).toContain(en.invitation.loveLetterFrom)
    expect(rendered.container.textContent).toContain(en.invitation.tapToOpen)
    expect(menuHeld()).toBe('false')
  })

  it('prints the couple on the top flap when the envelope is not addressed', async () => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)

    expect(topFlap().textContent).toContain(en.invitation.loveLetterFrom)
    expect(topFlap().textContent).toContain('Parima')
    expect(bottomFlap().textContent).not.toContain('Parima')
  })

  it('addresses the envelope to the guest on the top flap, with the couple signing at the bottom', async () => {
    await render(<EnvelopeScene guestName="Khun Somchai">{OVERVIEW}</EnvelopeScene>)

    expect(topFlap().textContent).toBe('Dear Khun Somchai')
    expect(bottomFlap().textContent).toContain(en.invitation.loveLetterFrom)
    expect(bottomFlap().textContent).toContain('Parima')
  })

  it('breaking the seal moves to /overview, lifts the page out as the card and holds the bottom menu back', async () => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)

    tap(sealButton()!)

    expect(stage()!.dataset.phase).toBe('opening')
    expect(window.location.pathname).toBe('/overview')
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
    expect(menuHeld()).toBe('true')
    expect(card().querySelector('[data-testid="card-menu-bar"]')).not.toBeNull()
    expect(card().textContent).toBe('Overview page')
    expect(card().hasAttribute('inert')).toBe(true)
    expect(page().hasAttribute('inert')).toBe(true)
    expect(petals()).not.toBeNull()
  })

  it('hands over to the real page once the card fills the screen, then fades the envelope away', async () => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)
    tap(sealButton()!)

    await wait(OPENING_TIMELINE.openAt - 1)
    expect(stage()!.dataset.phase).toBe('opening')

    await wait(1)
    expect(stage()!.dataset.phase).toBe('open')
    expect(flaps()).toHaveLength(0)
    expect(sealButton()).toBeNull()
    expect(page().hasAttribute('inert')).toBe(false)
    expect(page().hasAttribute('aria-hidden')).toBe(false)
    expect(document.activeElement).toBe(page())

    await wait(REVEAL_FADE_MS)
    expect(stage()).toBeNull()
    expect(rendered.container.textContent).toBe('Overview pagetrue')
  })

  it('lets the petals drift on over the page until the last one lands', async () => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)
    tap(sealButton()!)

    await wait(OPENING_TIMELINE.openAt)
    await wait(REVEAL_FADE_MS)
    expect(stage()).toBeNull()
    expect(petals()).not.toBeNull()

    await wait(OPENING_TIMELINE.petalsAt + PETALS_RUN_MS - OPENING_TIMELINE.openAt - REVEAL_FADE_MS)
    expect(petals()).toBeNull()
  })

  it('opens from a tap anywhere on the envelope, and only once', async () => {
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)

    tap(stage()!)
    tap(stage()!)
    await wait(OPENING_TIMELINE.openAt / 2)
    tap(stage()!)
    await wait(OPENING_TIMELINE.openAt / 2)

    expect(stage()!.dataset.phase).toBe('open')
  })

  it('with reduced motion, skips the petals and is ready almost at once', async () => {
    stubMedia({ reduce: true })
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)

    tap(sealButton()!)
    expect(petals()).toBeNull()

    await wait(REDUCED_MOTION_OPEN_AT)
    expect(stage()!.dataset.phase).toBe('open')
    await wait(REDUCED_MOTION_REVEAL_FADE_MS)
    expect(stage()).toBeNull()
  })

  describe('on a desktop', () => {
    beforeEach(() => stubMedia({ desktop: true }))

    it('keeps the invitation card: the address, the page and the bottom menu stay as they are', async () => {
      await render(<EnvelopeScene guestName="Khun Somchai">{OVERVIEW}</EnvelopeScene>)

      tap(sealButton()!)
      await wait(OPENING_TIMELINE.openAt)
      await wait(REVEAL_FADE_MS)

      expect(stage()!.dataset.phase).toBe('open')
      expect(window.location.pathname).toBe('/')
      expect(menuHeld()).toBe('false')
      expect(page().hasAttribute('inert')).toBe(true)
      expect(card().hasAttribute('inert')).toBe(false)
      expect(card().textContent).toContain('Dear Khun Somchai')
      expect(document.activeElement).toBe(card())
    })

    it("holds the card's lines back until the card has come out of the envelope", async () => {
      await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)
      tap(sealButton()!)

      const enter = buttonNamed(rendered.container, en.invitation.enterWebsite)
      expect(enter.style.animation).toContain(`${OPENING_TIMELINE.cardEmergeAt + 1120}ms`)
    })

    it('lets the petals fall inside the envelope', async () => {
      await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)
      tap(sealButton()!)

      expect(stage()!.querySelector('[data-testid="petals"]')).not.toBeNull()
    })

    it('enters the website from the card', async () => {
      await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)
      tap(sealButton()!)
      await wait(OPENING_TIMELINE.openAt)

      tap(buttonNamed(rendered.container, en.invitation.enterWebsite))

      expect(push).toHaveBeenCalledWith('/overview')
    })
  })

  it('coming back to the page once it reads /overview shows the page without the envelope', async () => {
    pathname = '/overview'
    await render(<EnvelopeScene>{OVERVIEW}</EnvelopeScene>)

    expect(stage()).toBeNull()
    expect(page().hasAttribute('inert')).toBe(false)
    expect(menuHeld()).toBe('false')
  })

  it("speaks the invite's language on the envelope before it is opened", async () => {
    await render(
      <EnvelopeScene guestName="คุณนก" inviteLocale="th">
        {OVERVIEW}
      </EnvelopeScene>,
    )

    expect(sealButton(th.invitation.openAria)).not.toBeNull()
    expect(rendered.container.textContent).toContain(th.invitation.loveLetterFrom)
    expect(topFlap().textContent).toContain(th.invitation.dear.replace('{{name}}', 'คุณนก'))
  })
})
