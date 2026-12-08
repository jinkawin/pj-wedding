import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/locale/en/translations.json'
import { buttonNamed, flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'
import { MAX_SNAPS_PER_DEVICE } from '@/app/guest-photos/limits'

const uploadGuestPhoto = vi.fn()
const snapFrame = vi.fn()
vi.mock('@/app/guest-photos/actions', () => ({ uploadGuestPhoto }))
vi.mock('@/app/guest-photos/snapPhoto', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/app/guest-photos/snapPhoto')>()),
  snapFrame,
}))

const { default: GuestSnap, NICKNAME_KEY, SENT_COUNT_KEY } = await import('./GuestSnap')

const text = en.guestPhotos
const PHOTO = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1])], { type: 'image/jpeg' })

describe('GuestSnap', () => {
  let rendered: Rendered
  const stopTrack = vi.fn()
  const getUserMedia = vi.fn()
  const enumerateDevices = vi.fn()

  const $ = (selector: string) => rendered.container.querySelector(selector)
  const shutter = () => $(`button[aria-label="${text.snap}"]`) as HTMLButtonElement
  const nicknameInput = () => $('input#guest-nickname') as HTMLInputElement
  const status = () => $('[role="status"]')?.textContent
  const sentNicknames = () => uploadGuestPhoto.mock.calls.map(([formData]) => (formData as FormData).get('nickname'))

  const open = async () => {
    rendered = renderWithI18n(<GuestSnap />)
    await flush()
  }

  const typeNickname = (value: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(nicknameInput(), value)
      nicknameInput().dispatchEvent(new Event('input', { bubbles: true }))
    })

  const click = async (button: HTMLElement) => {
    act(() => button.click())
    await flush()
  }

  beforeEach(() => {
    localStorage.clear()
    stopTrack.mockReset()
    getUserMedia.mockReset().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] })
    enumerateDevices.mockReset().mockResolvedValue([{ kind: 'videoinput' }])
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { mediaDevices: { getUserMedia, enumerateDevices } }))
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:snap'), revokeObjectURL: vi.fn() }))
    snapFrame.mockReset().mockResolvedValue(PHOTO)
    uploadGuestPhoto.mockReset().mockResolvedValue({ ok: true })
  })

  afterEach(() => {
    rendered.unmount()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  describe('a first-time guest', () => {
    it('is asked their nickname before any camera opens', async () => {
      await open()

      expect(nicknameInput()).toBeTruthy()
      expect(buttonNamed(rendered.container, text.openCamera).disabled).toBe(true)
      expect(getUserMedia).not.toHaveBeenCalled()
    })

    it('cannot go on with a blank nickname', async () => {
      await open()
      typeNickname('   ')

      expect(buttonNamed(rendered.container, text.openCamera).disabled).toBe(true)
    })

    it('opens the back camera once they give a nickname, and remembers the name', async () => {
      await open()
      typeNickname('  Ploy ')
      await click(buttonNamed(rendered.container, text.openCamera))

      expect(getUserMedia).toHaveBeenCalledWith(expect.objectContaining({ video: expect.objectContaining({ facingMode: 'environment' }) }))
      expect(rendered.container.textContent).toContain('Snapping as Ploy.')
      expect(localStorage.getItem(NICKNAME_KEY)).toBe('Ploy')
      expect(shutter().disabled).toBe(false)
    })
  })

  describe('a returning guest', () => {
    beforeEach(() => localStorage.setItem(NICKNAME_KEY, 'Ploy'))

    it('is greeted by name and opens the camera with one tap', async () => {
      await open()
      expect(nicknameInput()).toBeNull()
      expect(getUserMedia).not.toHaveBeenCalled()

      await click(buttonNamed(rendered.container, text.openCamera))
      expect(getUserMedia).toHaveBeenCalledTimes(1)
    })

    it('can change their name, and later photos use the new one', async () => {
      await open()
      await click(buttonNamed(rendered.container, text.changeName))
      expect(nicknameInput().value).toBe('Ploy')

      typeNickname('Ploy & Mint')
      await click(buttonNamed(rendered.container, text.openCamera))
      await click(shutter())

      expect(sentNicknames()).toEqual(['Ploy & Mint'])
    })
  })

  describe('taking a photo', () => {
    beforeEach(() => localStorage.setItem(NICKNAME_KEY, 'Ploy'))

    const openCamera = async () => {
      await open()
      await click(buttonNamed(rendered.container, text.openCamera))
    }

    it('sends it straight away under their nickname', async () => {
      await openCamera()
      await click(shutter())

      expect(uploadGuestPhoto).toHaveBeenCalledTimes(1)
      expect(sentNicknames()).toEqual(['Ploy'])
      expect(((uploadGuestPhoto.mock.calls[0][0] as FormData).get('photo') as File).size).toBe(PHOTO.size)
      expect(status()).toBe(text.sent)
      expect($(`img[alt="${text.yourPhoto}"]`)).toBeTruthy()
    })

    it('counts down how many photos this phone may still send', async () => {
      await openCamera()
      expect(rendered.container.textContent).toContain(`${MAX_SNAPS_PER_DEVICE} photos left`)

      await click(shutter())
      expect(rendered.container.textContent).toContain(`${MAX_SNAPS_PER_DEVICE - 1} photos left`)
      expect(localStorage.getItem(SENT_COUNT_KEY)).toBe('1')
    })

    it('goes back to the live camera for another photo', async () => {
      await openCamera()
      await click(shutter())
      await click(buttonNamed(rendered.container, text.another))

      expect($(`img[alt="${text.yourPhoto}"]`)).toBeNull()
      expect(shutter().disabled).toBe(false)
    })

    it('offers to resend the same photo, or retake it, when sending fails', async () => {
      uploadGuestPhoto.mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      await openCamera()
      await click(shutter())
      expect(status()).toBe(text.failed)
      expect(localStorage.getItem(SENT_COUNT_KEY)).toBeNull()

      await click(buttonNamed(rendered.container, text.retry))
      expect(uploadGuestPhoto).toHaveBeenCalledTimes(2)
      expect(snapFrame).toHaveBeenCalledTimes(1)
      expect(status()).toBe(text.sent)
    })

    it('can drop a photo that failed and take a new one', async () => {
      uploadGuestPhoto.mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      await openCamera()
      await click(shutter())
      await click(buttonNamed(rendered.container, text.retake))

      expect(shutter().disabled).toBe(false)
      expect(uploadGuestPhoto).toHaveBeenCalledTimes(1)
    })

    it('sends nothing when the camera has no frame yet', async () => {
      snapFrame.mockResolvedValue(null)
      await openCamera()
      await click(shutter())

      expect(uploadGuestPhoto).not.toHaveBeenCalled()
    })

    it('switches to the selfie camera when the phone has two', async () => {
      enumerateDevices.mockResolvedValue([{ kind: 'videoinput' }, { kind: 'videoinput' }, { kind: 'audioinput' }])
      await openCamera()
      await click(buttonNamed(rendered.container, text.flip))

      expect(getUserMedia).toHaveBeenLastCalledWith(expect.objectContaining({ video: expect.objectContaining({ facingMode: 'user' }) }))
      expect(stopTrack).toHaveBeenCalledTimes(1)
    })

    it('shows no switch button on a device with one camera', async () => {
      await openCamera()

      expect(() => buttonNamed(rendered.container, text.flip)).toThrow()
    })

    it('explains, and can ask again, when the camera is refused', async () => {
      getUserMedia.mockRejectedValueOnce(new DOMException('denied', 'NotAllowedError'))
      await openCamera()
      expect(rendered.container.textContent).toContain(text.cameraBlocked)

      await click(buttonNamed(rendered.container, text.retry))
      expect(getUserMedia).toHaveBeenCalledTimes(2)
      expect(rendered.container.textContent).not.toContain(text.cameraBlocked)
    })

    it('turns the camera off when the guest leaves the page', async () => {
      await openCamera()
      rendered.unmount()
      rendered = renderWithI18n(<p />)

      expect(stopTrack).toHaveBeenCalledTimes(1)
    })
  })

  describe('the per-phone limit', () => {
    beforeEach(() => localStorage.setItem(NICKNAME_KEY, 'Ploy'))

    it('stops offering the camera once the phone has sent its share', async () => {
      localStorage.setItem(SENT_COUNT_KEY, String(MAX_SNAPS_PER_DEVICE))
      await open()

      expect(() => buttonNamed(rendered.container, text.openCamera)).toThrow()
      expect(rendered.container.textContent).toContain(`You've shared ${MAX_SNAPS_PER_DEVICE} photos. Thank you!`)
    })

    it('offers no further photo after the last one is sent', async () => {
      localStorage.setItem(SENT_COUNT_KEY, String(MAX_SNAPS_PER_DEVICE - 1))
      await open()
      await click(buttonNamed(rendered.container, text.openCamera))
      await click(shutter())

      expect(status()).toBe(text.sent)
      expect(() => buttonNamed(rendered.container, text.another)).toThrow()
      expect(rendered.container.textContent).toContain('Thank you!')
    })
  })
})
