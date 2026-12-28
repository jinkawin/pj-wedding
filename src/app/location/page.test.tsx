import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { weddingConfig } from '@/configs/app'
import en from '@/locale/en/translations.json'
import { flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'

const { default: LocationPage } = await import('./page')

describe('LocationPage', () => {
  let rendered: Rendered
  let writeText: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
  })

  afterEach(() => {
    rendered.unmount()
    vi.useRealTimers()
  })

  it('shows the map tap hint overlay and arrival details', async () => {
    rendered = renderWithI18n(<LocationPage />)
    await flush()

    const text = rendered.container.textContent ?? ''
    expect(text).toContain(en.location.tapToOpenMap)
    expect(text).toContain(weddingConfig.location.area)
    expect(text).toContain(en.location.parkingTitle)
    expect(text).toContain(en.location.taxiTitle)
  })

  it('copies the full venue address and resets the confirmation label', async () => {
    rendered = renderWithI18n(<LocationPage />)
    await flush()

    const copyBtn = Array.from(rendered.container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes(en.location.copyAddress),
    )!

    await act(() => {
      copyBtn.click()
    })
    await flush()

    expect(writeText).toHaveBeenCalledWith(`${weddingConfig.location.venueName}, ${weddingConfig.location.area}`)
    expect(copyBtn.textContent).toContain(en.location.copied)

    act(() => vi.advanceTimersByTime(2500))
    expect(copyBtn.textContent).toContain(en.location.copyAddress)
  })
})
