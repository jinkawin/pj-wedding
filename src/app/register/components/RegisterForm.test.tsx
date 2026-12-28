import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/locale/en/translations.json'
import { MAX_CHILDREN, MAX_FOLLOWERS } from '@/app/register/usecase'
import { flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'

const submitRsvp = vi.fn()
vi.mock('@/app/register/actions', () => ({ submitRsvp: (...args: unknown[]) => submitRsvp(...args) }))
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

const { default: RegisterForm } = await import('./RegisterForm')

describe('RegisterForm', () => {
  let rendered: Rendered

  const r = en.register
  const btn = (name: string) =>
    Array.from(rendered.container.querySelectorAll('button')).find(
      (b) => b.getAttribute('aria-label') === name || b.textContent?.trim() === name,
    ) as HTMLButtonElement | undefined
  const link = (name: string) =>
    Array.from(rendered.container.querySelectorAll('a')).find((a) => a.textContent?.trim() === name) as
      | HTMLAnchorElement
      | undefined
  const input = (id: string) => rendered.container.querySelector(`#${id}`) as HTMLInputElement | null
  const output = (id: string) => rendered.container.querySelector(`output#${id}`) as HTMLOutputElement | null

  const fillInput = (el: HTMLInputElement, value: string) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    act(() => {
      setter.call(el, value)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
  }

  const render = async (props?: { initialName?: string; showBlessings?: boolean }) => {
    rendered = renderWithI18n(<RegisterForm {...props} />)
    await flush()
  }

  beforeEach(() => {
    submitRsvp.mockReset()
    submitRsvp.mockResolvedValue({ ok: true })
    localStorage.clear()
  })

  afterEach(() => {
    rendered.unmount()
  })

  it('prefills the guest name from the invite cookie and sets autocomplete attributes', async () => {
    await render({ initialName: 'Khun Somchai' })

    expect(input('name')?.value).toBe('Khun Somchai')
    expect(input('name')?.getAttribute('autocomplete')).toBe('name')
    expect(input('nickname')?.getAttribute('autocomplete')).toBe('nickname')
  })

  it('places Attendance first with aria-pressed states and hides party/guest counts when declining', async () => {
    await render()

    const accept = btn(r.acceptOption)!
    const decline = btn(r.declineOption)!
    expect(accept.getAttribute('aria-pressed')).toBe('true')
    expect(decline.getAttribute('aria-pressed')).toBe('false')
    expect(output('followersCount')).not.toBeNull()
    expect(output('childrenCount')).not.toBeNull()
    expect(btn(r.groomPartyOption)?.getAttribute('aria-pressed')).toBe('true')

    act(() => decline.click())

    expect(accept.getAttribute('aria-pressed')).toBe('false')
    expect(decline.getAttribute('aria-pressed')).toBe('true')
    expect(output('followersCount')).toBeNull()
    expect(output('childrenCount')).toBeNull()
    expect(btn(r.groomPartyOption)).toBeUndefined()
  })

  it('uses accessible steppers that clamp counts between 0 and the maximum', async () => {
    await render()

    const incFollowers = btn(r.increaseCount.replace('{{label}}', r.followersLabel))!
    const decFollowers = btn(r.decreaseCount.replace('{{label}}', r.followersLabel))!
    expect(decFollowers.disabled).toBe(true)

    act(() => incFollowers.click())
    expect(output('followersCount')?.textContent).toBe('1')
    expect(decFollowers.disabled).toBe(false)

    act(() => decFollowers.click())
    expect(output('followersCount')?.textContent).toBe('0')

    for (let i = 0; i < MAX_FOLLOWERS + 2; i++) act(() => incFollowers.click())
    expect(output('followersCount')?.textContent).toBe(String(MAX_FOLLOWERS))
    expect(incFollowers.disabled).toBe(true)

    const incChildren = btn(r.increaseCount.replace('{{label}}', r.childrenLabel))!
    for (let i = 0; i < MAX_CHILDREN + 1; i++) act(() => incChildren.click())
    expect(output('childrenCount')?.textContent).toBe(String(MAX_CHILDREN))
    expect(incChildren.disabled).toBe(true)
  })

  it('sends zero guest counts when declining after incrementing counts', async () => {
    await render({ initialName: 'Jane' })
    fillInput(input('nickname')!, 'J')
    act(() => btn(r.increaseCount.replace('{{label}}', r.followersLabel))!.click())
    act(() => btn(r.increaseCount.replace('{{label}}', r.childrenLabel))!.click())
    act(() => btn(r.declineOption)!.click())

    await act(() => {
      rendered.container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    await flush()

    expect(submitRsvp).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Jane',
        nickname: 'J',
        attendance: 'declined',
        followersCount: 0,
        childrenCount: 0,
      }),
    )
    expect(btn(en.countdown.addToCalendar)).toBeUndefined()
    expect(link(r.venueMap)?.getAttribute('href')).toBe('/location')
    expect(link(r.writeBlessing)?.getAttribute('href')).toBe('/blessings')
  })

  it('shows Add to Calendar, Venue Map, and Write a Blessing after attending submission', async () => {
    await render({ initialName: 'John', showBlessings: true })
    fillInput(input('nickname')!, 'Johnny')

    await act(() => {
      rendered.container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    await flush()

    expect(btn(en.countdown.addToCalendar)).not.toBeUndefined()
    expect(link(r.venueMap)?.getAttribute('href')).toBe('/location')
    expect(link(r.writeBlessing)?.getAttribute('href')).toBe('/blessings')
  })

  it('hides the Write a Blessing link when blessings page is disabled', async () => {
    await render({ initialName: 'John', showBlessings: false })
    fillInput(input('nickname')!, 'Johnny')

    await act(() => {
      rendered.container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    await flush()

    expect(link(r.writeBlessing)).toBeUndefined()
  })
})
