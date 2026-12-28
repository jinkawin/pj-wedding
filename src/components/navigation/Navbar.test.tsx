import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'
import { holdMenusUntilScroll, releaseMenus } from '@/components/navigation/menuHold'

vi.mock('next/navigation', () => ({ usePathname: () => '/overview' }))
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

const { default: Navbar } = await import('./Navbar')

describe('Navbar held back after the envelope opens', () => {
  let rendered: Rendered

  const header = () => rendered.container.querySelector('header') as HTMLElement
  const isHeld = () => header().hasAttribute('data-held')

  const scrollTo = (y: number) =>
    act(() => {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
      window.dispatchEvent(new Event('scroll'))
    })

  const render = async () => {
    rendered = renderWithI18n(<Navbar hiddenPages={[]} />)
    await flush()
  }

  beforeEach(() => {
    releaseMenus()
    vi.spyOn(document.body, 'getBoundingClientRect').mockReturnValue({ height: window.innerHeight * 3 } as DOMRect)
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-width'), media: query }))
    vi.stubGlobal('scrollBy', vi.fn())
  })

  afterEach(() => {
    rendered.unmount()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('shows at once on a visit that did not come through the envelope', async () => {
    await render()

    expect(isHeld()).toBe(false)
  })

  it('links the brand mark to /overview', async () => {
    await render()

    expect(header().querySelector('a')?.getAttribute('href')).toBe('/overview')
  })

  it('hides the brand and header chrome on mobile while keeping utility controls interactive until scroll', async () => {
    holdMenusUntilScroll()
    await render()

    const brand = header().querySelector('a') as HTMLElement
    const controls = header().querySelector('.max-lg\\:pointer-events-auto') as HTMLElement
    expect(isHeld()).toBe(true)
    expect(header().getAttribute('aria-hidden')).toBeNull()
    expect(header().className).toContain('max-lg:fixed')
    expect(header().className).toContain('max-lg:bg-transparent')
    expect(brand.className).toContain('max-lg:opacity-0')
    expect(controls).not.toBeNull()

    await scrollTo(40)

    expect(isHeld()).toBe(false)
    expect(header().className).not.toContain('max-lg:fixed')
    expect(brand.className).not.toContain('max-lg:opacity-0')
  })

  it('coming back above the page, scrolls on by its height so the page stays still', async () => {
    holdMenusUntilScroll()
    await render()
    vi.spyOn(header(), 'offsetHeight', 'get').mockReturnValue(65)

    await scrollTo(40)

    expect(window.scrollBy).toHaveBeenCalledWith(0, 65)
  })

  it('leaves the scroll alone on a desktop, where the bar never left the page', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query }))
    holdMenusUntilScroll()
    await render()

    await scrollTo(40)

    expect(isHeld()).toBe(false)
    expect(window.scrollBy).not.toHaveBeenCalled()
  })

  it('comes in when a keyboard user tabs into it', async () => {
    holdMenusUntilScroll()
    await render()

    act(() => header().querySelector('a')!.focus())

    expect(isHeld()).toBe(false)
  })
})
