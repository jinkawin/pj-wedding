import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/locale/en/translations.json'
import { HiddenPagesProvider } from '@/components/navigation/HiddenPagesContext'
import { buttonNamed, flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'

const shareGuestPhoto = vi.fn()
vi.mock('@/app/guest-photos/sharePhoto', () => ({ shareGuestPhoto }))

const { default: CapturedGallery } = await import('./CapturedGallery')

const text = en.photoBooth
// A 1×1 PNG, like the booth's canvas snapshots.
const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='
const PHOTO = { id: 'shot-1', dataUrl: PNG_DATA_URL, timestamp: 1 }

describe('<CapturedGallery> sharing', () => {
  let rendered: Rendered

  beforeEach(() => {
    shareGuestPhoto.mockReset().mockResolvedValue({ ok: true })
    rendered = renderWithI18n(<CapturedGallery photos={[PHOTO]} onDeletePhoto={() => {}} />)
  })

  afterEach(() => rendered.unmount())

  it('sends the snapshot to the guest photo wall', async () => {
    act(() => buttonNamed(rendered.container, text.shareToWall).click())
    await flush()

    const sent = shareGuestPhoto.mock.calls[0][0] as Blob
    expect(sent.type).toBe('image/png')
    expect(sent.size).toBeGreaterThan(0)
    expect(buttonNamed(rendered.container, text.shared).disabled).toBe(true)
  })

  it('lets the guest try again when sending fails', async () => {
    shareGuestPhoto.mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
    act(() => buttonNamed(rendered.container, text.shareToWall).click())
    await flush()

    const retry = buttonNamed(rendered.container, text.shareFailed)
    expect(retry.disabled).toBe(false)
    act(() => retry.click())
    await flush()

    expect(shareGuestPhoto).toHaveBeenCalledTimes(2)
    expect(buttonNamed(rendered.container, text.shared)).toBeTruthy()
  })

  it('shows no share button while the guest photo page is turned off', () => {
    rendered.rerender(
      <HiddenPagesProvider hiddenPages={['/guest-photos']}>
        <CapturedGallery photos={[PHOTO]} onDeletePhoto={() => {}} />
      </HiddenPagesProvider>,
    )

    expect(rendered.container.textContent).not.toContain(text.shareToWall)
    expect(rendered.container.textContent).toContain(text.download)
  })

  it('shows no share button before any photo is taken', () => {
    rendered.rerender(<CapturedGallery photos={[]} onDeletePhoto={() => {}} />)

    expect(rendered.container.textContent).not.toContain(text.shareToWall)
  })
})
