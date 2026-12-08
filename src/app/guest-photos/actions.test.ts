import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const readSheetConfig = vi.fn()
const readInviteCookie = vi.fn()
const sendPhotoToDrive = vi.fn()

vi.mock('@/libs/googleSheet', () => ({ readSheetConfig }))
vi.mock('@/libs/inviteCookie', () => ({ readInviteCookie }))
vi.mock('@/app/guest-photos/usecase', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/app/guest-photos/usecase')>()),
  sendPhotoToDrive,
}))

const { uploadGuestPhoto } = await import('./actions')

const CONFIG = { url: 'https://script.example/exec', secret: 's3cret' }
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9])

const formWith = (value: Blob | string | null) => {
  const formData = new FormData()
  if (value !== null) formData.append('photo', value)

  return formData
}

beforeEach(() => {
  readSheetConfig.mockReset().mockReturnValue(CONFIG)
  readInviteCookie.mockReset().mockResolvedValue(null)
  sendPhotoToDrive.mockReset().mockResolvedValue(true)
  vi.stubEnv('ENABLE_PAGE_GUEST_PHOTOS', 'true')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('uploadGuestPhoto', () => {
  it('saves a JPEG under the invited guest’s name', async () => {
    readInviteCookie.mockResolvedValue({ guestName: 'Khun Somchai', locale: 'th' })

    expect(await uploadGuestPhoto(formWith(new Blob([JPEG])))).toEqual({ ok: true })
    expect(sendPhotoToDrive).toHaveBeenCalledWith(JPEG, 'Khun Somchai', CONFIG)
  })

  it('saves a photo from a guest without an invite link as "Guest"', async () => {
    await uploadGuestPhoto(formWith(new Blob([JPEG])))

    expect(sendPhotoToDrive).toHaveBeenCalledWith(JPEG, 'Guest', CONFIG)
  })

  it.each([
    ['no photo', null],
    ['text instead of a file', 'hello'],
    ['a file that is not a JPEG', new Blob(['GIF89a'])],
  ])('refuses %s without calling the script', async (_label, value) => {
    expect(await uploadGuestPhoto(formWith(value))).toEqual({ ok: false, reason: 'invalid' })
    expect(sendPhotoToDrive).not.toHaveBeenCalled()
  })

  it('says unavailable when the sheet is not set up', async () => {
    readSheetConfig.mockReturnValue(null)

    expect(await uploadGuestPhoto(formWith(new Blob([JPEG])))).toEqual({ ok: false, reason: 'unavailable' })
    expect(sendPhotoToDrive).not.toHaveBeenCalled()
  })

  it('never calls the script while the page is turned off', async () => {
    vi.stubEnv('ENABLE_PAGE_GUEST_PHOTOS', '')

    expect(await uploadGuestPhoto(formWith(new Blob([JPEG])))).toEqual({ ok: false, reason: 'unavailable' })
    expect(sendPhotoToDrive).not.toHaveBeenCalled()
  })

  it('says unavailable when the script does not save the photo', async () => {
    sendPhotoToDrive.mockResolvedValue(false)

    expect(await uploadGuestPhoto(formWith(new Blob([JPEG])))).toEqual({ ok: false, reason: 'unavailable' })
  })
})
