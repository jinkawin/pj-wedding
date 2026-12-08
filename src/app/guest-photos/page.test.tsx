import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/locale/en/translations.json'
import { buttonNamed, flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'
import { REFRESH_MS } from './components/useWallPhotos'
import { NEXT_EVERY_MS } from './components/PhotoSlideshow'

vi.mock('@/app/guest-photos/actions', () => ({ uploadGuestPhoto: vi.fn() }))

const { default: GuestPhotosPage } = await import('./page')

const text = en.guestPhotos
const listReply = (ids: string[]) => new Response(JSON.stringify({ photos: ids.map((id) => ({ id })) }))
const imageIds = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('img')).map((img) => new URL(img.src).searchParams.get('id'))

describe('guest photos page', () => {
  let rendered: Rendered
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    rendered.unmount()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  const open = async () => {
    rendered = renderWithI18n(<GuestPhotosPage />)
    await flush()
  }

  it('shows the title and asks the guest their nickname', async () => {
    fetchMock.mockResolvedValue(listReply([]))
    await open()

    expect(rendered.container.querySelector('h1')?.textContent).toBe(text.title)
    expect(rendered.container.querySelector('label[for="guest-nickname"]')?.textContent).toBe(text.nicknameLabel)
    expect(buttonNamed(rendered.container, text.openCamera)).toBeTruthy()
  })

  it('invites the first photo when the wall is empty, without the view switch', async () => {
    fetchMock.mockResolvedValue(listReply([]))
    await open()

    expect(rendered.container.textContent).toContain(text.empty)
    expect(rendered.container.textContent).not.toContain(text.viewSlideshow)
  })

  it('shows an empty wall, not an error, when the list cannot be loaded', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await open()

    expect(rendered.container.textContent).toContain(text.empty)
  })

  it('shows the approved photos on the wall', async () => {
    fetchMock.mockResolvedValue(listReply(['photo-aaaaaa1', 'photo-bbbbbb2']))
    await open()

    expect(imageIds(rendered.container).sort()).toEqual(['photo-aaaaaa1', 'photo-bbbbbb2'])
    expect(buttonNamed(rendered.container, text.viewWall).getAttribute('aria-pressed')).toBe('true')
  })

  it('switches to a slideshow that moves on by itself', async () => {
    fetchMock.mockResolvedValue(listReply(['photo-aaaaaa1', 'photo-bbbbbb2']))
    await open()
    act(() => buttonNamed(rendered.container, text.viewSlideshow).click())

    const first = imageIds(rendered.container)
    expect(first).toHaveLength(1)
    expect(buttonNamed(rendered.container, text.fullscreen)).toBeTruthy()

    act(() => vi.advanceTimersByTime(NEXT_EVERY_MS))
    const second = imageIds(rendered.container)
    expect(second).toHaveLength(1)
    expect(second).not.toEqual(first)
  })

  it('picks up newly approved photos without a reload', async () => {
    fetchMock.mockResolvedValueOnce(listReply(['photo-aaaaaa1'])).mockResolvedValueOnce(listReply(['photo-aaaaaa1', 'photo-new0001']))
    await open()
    expect(imageIds(rendered.container)).toEqual(['photo-aaaaaa1'])

    act(() => vi.advanceTimersByTime(REFRESH_MS))
    await flush()

    expect(imageIds(rendered.container)).toEqual(['photo-aaaaaa1', 'photo-new0001'])
  })

  it('keeps showing the photos it has when a refresh fails', async () => {
    fetchMock.mockResolvedValueOnce(listReply(['photo-aaaaaa1'])).mockRejectedValueOnce(new TypeError('offline'))
    await open()
    act(() => vi.advanceTimersByTime(REFRESH_MS))
    await flush()

    expect(imageIds(rendered.container)).toEqual(['photo-aaaaaa1'])
  })
})
