import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/locale/en/translations.json'
import { flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'

const shareGuestPhoto = vi.fn()
vi.mock('@/app/guest-photos/sharePhoto', () => ({ shareGuestPhoto }))

const { default: PhotoUploader } = await import('./PhotoUploader')

const text = en.guestPhotos
const file = (name: string) => new File(['x'], name, { type: 'image/jpeg' })

describe('<PhotoUploader>', () => {
  let rendered: Rendered

  beforeEach(() => {
    shareGuestPhoto.mockReset().mockResolvedValue({ ok: true })
    rendered = renderWithI18n(<PhotoUploader />)
  })

  afterEach(() => rendered.unmount())

  const input = () => rendered.container.querySelector<HTMLInputElement>('input[type="file"]')!
  const button = () => rendered.container.querySelector('button')!
  const status = () => rendered.container.querySelector('[role="status"]')?.textContent

  const choose = (files: File[]) =>
    act(() => {
      Object.defineProperty(input(), 'files', { value: files, configurable: true })
      input().dispatchEvent(new Event('change', { bubbles: true }))
    })

  it('offers to share photos, taking several images at once', () => {
    expect(button().textContent).toBe(text.share)
    expect(input().accept).toBe('image/*')
    expect(input().multiple).toBe(true)
  })

  it('opens the photo picker from the button', () => {
    const click = vi.spyOn(input(), 'click')
    act(() => button().click())

    expect(click).toHaveBeenCalled()
  })

  it('sends each chosen photo one after another and thanks the guest', async () => {
    const photos = [file('a.jpg'), file('b.jpg')]
    await choose(photos)
    await flush()

    expect(shareGuestPhoto.mock.calls.map(([photo]) => photo)).toEqual(photos)
    expect(status()).toBe(text.thanks)
    expect(button().disabled).toBe(false)
  })

  it('shows progress and blocks a second batch while sending', async () => {
    let finish: (value: { ok: true }) => void = () => {}
    shareGuestPhoto.mockImplementation(() => new Promise((resolve) => (finish = resolve)))
    await choose([file('a.jpg'), file('b.jpg')])

    expect(button().textContent).toBe('Sending 1 of 2…')
    expect(button().disabled).toBe(true)

    act(() => finish({ ok: true }))
    await flush()
    expect(button().textContent).toBe('Sending 2 of 2…')
    act(() => finish({ ok: true }))
    await flush()
  })

  it('says when a photo could not be sent', async () => {
    shareGuestPhoto.mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
    await choose([file('a.jpg'), file('b.jpg')])
    await flush()

    expect(status()).toBe(text.failed)
  })

  it('sends at most ten photos from one pick', async () => {
    await choose(Array.from({ length: 15 }, (_, index) => file(`${index}.jpg`)))
    await flush()

    expect(shareGuestPhoto).toHaveBeenCalledTimes(10)
  })
})
