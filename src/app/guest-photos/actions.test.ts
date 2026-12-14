import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const readSheetConfig = vi.fn()
const sendPhotoToDrive = vi.fn()

vi.mock('@/libs/googleSheet', () => ({ readSheetConfig }))
vi.mock('@/app/guest-photos/usecase', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/app/guest-photos/usecase')>()),
  sendPhotoToDrive,
}))

const { uploadGuestPhoto } = await import('./actions')

const CONFIG = { url: 'https://script.example/exec', secret: 's3cret' }
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9])

const formWith = (photo: Blob | string | null, nickname: string | null = 'Ploy') => {
  const formData = new FormData()
  if (photo !== null) formData.append('photo', photo)
  if (nickname !== null) formData.append('nickname', nickname)

  return formData
}

beforeEach(() => {
  readSheetConfig.mockReset().mockReturnValue(CONFIG)
  sendPhotoToDrive.mockReset().mockResolvedValue(true)
  vi.stubEnv('DISABLE_PAGE_GUEST_PHOTOS', 'false')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('uploadGuestPhoto', () => {
  it('saves a JPEG under the nickname the guest typed', async () => {
    expect(await uploadGuestPhoto(formWith(new Blob([JPEG]), '  Ploy  ไพลิน '))).toEqual({ ok: true })
    expect(sendPhotoToDrive).toHaveBeenCalledWith(JPEG, 'Ploy ไพลิน', CONFIG)
  })

  it.each([
    ['no photo', null],
    ['text instead of a file', 'hello'],
    ['a file that is not a JPEG', new Blob(['GIF89a'])],
  ])('refuses %s without calling the script', async (_label, photo) => {
    expect(await uploadGuestPhoto(formWith(photo))).toEqual({ ok: false, reason: 'invalid' })
    expect(sendPhotoToDrive).not.toHaveBeenCalled()
  })

  it.each([
    ['no nickname', null],
    ['a blank nickname', '   '],
    ['a nickname over 30 characters', 'x'.repeat(31)],
  ])('refuses a photo with %s', async (_label, nickname) => {
    expect(await uploadGuestPhoto(formWith(new Blob([JPEG]), nickname))).toEqual({ ok: false, reason: 'invalid' })
    expect(sendPhotoToDrive).not.toHaveBeenCalled()
  })

  it('says unavailable when the sheet is not set up', async () => {
    readSheetConfig.mockReturnValue(null)

    expect(await uploadGuestPhoto(formWith(new Blob([JPEG])))).toEqual({ ok: false, reason: 'unavailable' })
    expect(sendPhotoToDrive).not.toHaveBeenCalled()
  })

  it('never calls the script while the page is turned off', async () => {
    vi.stubEnv('DISABLE_PAGE_GUEST_PHOTOS', 'true')

    expect(await uploadGuestPhoto(formWith(new Blob([JPEG])))).toEqual({ ok: false, reason: 'unavailable' })
    expect(sendPhotoToDrive).not.toHaveBeenCalled()
  })

  it('says unavailable when the script does not save the photo', async () => {
    sendPhotoToDrive.mockResolvedValue(false)

    expect(await uploadGuestPhoto(formWith(new Blob([JPEG])))).toEqual({ ok: false, reason: 'unavailable' })
  })
})
