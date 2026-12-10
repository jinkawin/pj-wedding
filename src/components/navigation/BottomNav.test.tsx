import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'
import { holdMenusUntilScroll, releaseMenus } from '@/components/navigation/menuHold'

let pathname = '/overview'
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

const { default: BottomNav } = await import('./BottomNav')

describe('BottomNav held back after the envelope opens', () => {
  let rendered: Rendered

  const nav = () => rendered.container.querySelector('nav') as HTMLElement
  const isHeld = () => nav().hasAttribute('data-held')

  const setPageHeight = (height: number) =>
    vi.spyOn(document.body, 'getBoundingClientRect').mockReturnValue({ height } as DOMRect)

  const scrollTo = (y: number) =>
    act(() => {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
      window.dispatchEvent(new Event('scroll'))
    })

  const render = async () => {
    rendered = renderWithI18n(<BottomNav hiddenPages={[]} />)
    await flush()
  }

  beforeEach(() => {
    pathname = '/overview'
    releaseMenus()
    setPageHeight(window.innerHeight * 3)
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
  })

  afterEach(() => {
    rendered.unmount()
    vi.restoreAllMocks()
  })

  it('shows at once on a visit that did not come through the envelope', async () => {
    await render()

    expect(isHeld()).toBe(false)
  })

  it('stays out of sight, but in the page for screen readers, until the guest scrolls down', async () => {
    holdMenusUntilScroll()
    await render()

    expect(isHeld()).toBe(true)
    expect(nav().getAttribute('aria-hidden')).toBeNull()
    expect(nav().hasAttribute('inert')).toBe(false)
    expect(nav().className).toContain('translate-y-full')

    await scrollTo(10)
    expect(isHeld()).toBe(true)

    await scrollTo(40)
    expect(isHeld()).toBe(false)
  })

  it('stays once shown, even back at the top', async () => {
    holdMenusUntilScroll()
    await render()

    await scrollTo(200)
    await scrollTo(0)

    expect(isHeld()).toBe(false)
  })

  it('comes in when a keyboard user tabs into it', async () => {
    holdMenusUntilScroll()
    await render()

    act(() => nav().querySelector('a')!.focus())

    expect(isHeld()).toBe(false)
  })

  it('shows at once when the page is too short to scroll', async () => {
    setPageHeight(window.innerHeight)
    holdMenusUntilScroll()
    await render()

    expect(isHeld()).toBe(false)
  })

  it('shows on any other page the guest moves to', async () => {
    holdMenusUntilScroll()
    await render()

    pathname = '/location'
    rendered.rerender(<BottomNav hiddenPages={[]} />)
    await flush()

    expect(isHeld()).toBe(false)
  })
})
