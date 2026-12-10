import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/locale/en/translations.json'
import { flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'

let pathname = '/'
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))

const { BackgroundMusicProvider, MuteButton } = await import('./BackgroundMusic')

describe('BackgroundMusic', () => {
  let rendered: Rendered
  let autoplayAllowed: boolean
  let playing: boolean

  const audio = () => rendered.container.querySelector('audio') as HTMLAudioElement
  const muteButton = () => rendered.container.querySelector('button') as HTMLButtonElement
  const render = async () => {
    rendered = renderWithI18n(
      <BackgroundMusicProvider>
        <MuteButton />
      </BackgroundMusicProvider>,
    )
    await flush()
  }
  const tapPage = async () => {
    act(() => document.body.click())
    await flush()
  }

  beforeEach(() => {
    pathname = '/'
    autoplayAllowed = false
    playing = false
    sessionStorage.clear()
    localStorage.clear()
    vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(() => !playing)
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {
      playing = false
    })
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => {
      if (!autoplayAllowed) return Promise.reject(new DOMException('blocked', 'NotAllowedError'))
      playing = true

      return Promise.resolve()
    })
  })

  afterEach(() => {
    rendered.unmount()
    vi.restoreAllMocks()
  })

  it('loops the opening song', async () => {
    await render()

    expect(audio().getAttribute('src')).toBe('/audio/opening.m4a')
    expect(audio().loop).toBe(true)
  })

  it('starts on the first tap when the browser blocks autoplay', async () => {
    await render()
    expect(playing).toBe(false)

    autoplayAllowed = true
    await tapPage()

    expect(playing).toBe(true)
  })

  it('starts at once when the browser allows autoplay', async () => {
    autoplayAllowed = true
    await render()

    expect(playing).toBe(true)
  })

  it('mutes and unmutes from the button', async () => {
    await render()
    expect(muteButton().getAttribute('aria-label')).toBe(en.music.mute)

    act(() => muteButton().click())
    expect(audio().muted).toBe(true)
    expect(muteButton().getAttribute('aria-label')).toBe(en.music.unmute)

    act(() => muteButton().click())
    expect(audio().muted).toBe(false)
    expect(muteButton().getAttribute('aria-label')).toBe(en.music.mute)
  })

  it('stays muted after a reload in the same tab', async () => {
    await render()
    act(() => muteButton().click())
    rendered.unmount()

    await render()

    expect(audio().muted).toBe(true)
    expect(muteButton().getAttribute('aria-label')).toBe(en.music.unmute)
  })

  it('stays quiet on the admin page', async () => {
    pathname = '/admin'
    autoplayAllowed = true
    await render()
    await tapPage()

    expect(playing).toBe(false)
  })
})
