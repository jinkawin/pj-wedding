import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/locale/en/translations.json'
import th from '@/locale/th/translations.json'
import { buttonNamed, flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'
import { OPENING_TIMELINE, REDUCED_MOTION_OPEN_AT } from '@/app/landing/openingTimeline'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

const { default: EnvelopeScene } = await import('./EnvelopeScene')

describe('EnvelopeScene', () => {
  let rendered: Rendered

  const $ = (selector: string) => rendered.container.querySelector(selector)
  const stage = () => $('[data-testid="envelope-stage"]') as HTMLElement
  const card = () => $('[data-testid="invitation-card"]') as HTMLElement
  const sealButton = (label = en.invitation.openAria) => $(`button[aria-label="${label}"]`) as HTMLButtonElement | null
  const flaps = () => rendered.container.querySelectorAll('[data-testid="envelope-flap"]')
  const petals = () => $('[data-testid="petals"]')

  const render = async (ui: React.ReactElement) => {
    rendered = renderWithI18n(ui)
    await flush()
  }

  const tap = (element: HTMLElement) => act(() => element.click())
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

  const stubReducedMotion = (reduce: boolean) =>
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce'), media: query }))

  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    push.mockReset()
    stubReducedMotion(false)
  })

  afterEach(() => {
    rendered.unmount()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('starts sealed, with the card tucked away from taps and screen readers', async () => {
    await render(<EnvelopeScene />)

    expect(stage().dataset.phase).toBe('sealed')
    expect(sealButton()).not.toBeNull()
    expect(flaps()).toHaveLength(4)
    expect(card().hasAttribute('inert')).toBe(true)
    expect(card().getAttribute('aria-hidden')).toBe('true')
    expect(rendered.container.textContent).toContain(en.invitation.loveLetterFrom)
    expect(rendered.container.textContent).toContain(en.invitation.tapToOpen)
  })

  it('addresses the envelope to the guest', async () => {
    await render(<EnvelopeScene guestName="Khun Somchai" />)

    expect(flaps()[0].textContent).toContain('Dear Khun Somchai')
  })

  it('breaks the seal, folds the flaps away, and hands over to the card once they are gone', async () => {
    await render(<EnvelopeScene />)

    tap(sealButton()!)
    expect(stage().dataset.phase).toBe('opening')
    expect(card().hasAttribute('inert')).toBe(true)
    expect(petals()).not.toBeNull()

    await wait(OPENING_TIMELINE.openAt - 1)
    expect(stage().dataset.phase).toBe('opening')

    await wait(1)
    expect(stage().dataset.phase).toBe('open')
    expect(flaps()).toHaveLength(0)
    expect(sealButton()).toBeNull()
    expect(card().hasAttribute('inert')).toBe(false)
    expect(card().hasAttribute('aria-hidden')).toBe(false)
    expect(document.activeElement).toBe(card())
  })

  it('opens from a tap anywhere on the envelope, and only once', async () => {
    await render(<EnvelopeScene />)

    tap(stage())
    tap(stage())
    await wait(OPENING_TIMELINE.openAt / 2)
    tap(stage())
    await wait(OPENING_TIMELINE.openAt / 2)

    expect(stage().dataset.phase).toBe('open')
  })

  it("holds the card's lines back until the card has come out of the envelope", async () => {
    await render(<EnvelopeScene />)
    tap(sealButton()!)

    const enter = buttonNamed(rendered.container, en.invitation.enterWebsite)
    expect(enter.style.animation).toContain(`${OPENING_TIMELINE.cardEmergeAt + 1120}ms`)
  })

  it('with reduced motion, skips the petals and is ready almost at once', async () => {
    stubReducedMotion(true)
    await render(<EnvelopeScene />)

    tap(sealButton()!)
    expect(petals()).toBeNull()
    expect(buttonNamed(rendered.container, en.invitation.enterWebsite).style.animation).toContain(' 1120ms')

    await wait(REDUCED_MOTION_OPEN_AT)
    expect(stage().dataset.phase).toBe('open')
  })

  it('enters the website from the card', async () => {
    await render(<EnvelopeScene />)
    tap(sealButton()!)
    await wait(OPENING_TIMELINE.openAt)

    tap(buttonNamed(rendered.container, en.invitation.enterWebsite))

    expect(push).toHaveBeenCalledWith('/overview')
  })

  it("speaks the invite's language on the envelope before it is opened", async () => {
    await render(<EnvelopeScene guestName="คุณนก" inviteLocale="th" />)

    expect(sealButton(th.invitation.openAria)).not.toBeNull()
    expect(rendered.container.textContent).toContain(th.invitation.loveLetterFrom)
    expect(flaps()[0].textContent).toContain(th.invitation.dear.replace('{{name}}', 'คุณนก'))
  })
})
