import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_PHOTO_BYTES } from './limits'

const uploadGuestPhoto = vi.fn()
vi.mock('@/app/guest-photos/actions', () => ({ uploadGuestPhoto }))

const { ENCODINGS, encodeWithinLimit, shareGuestPhoto } = await import('./sharePhoto')

const blobOfSize = (size: number) => new Blob([new Uint8Array(size)], { type: 'image/jpeg' })

describe('encodeWithinLimit', () => {
  it('keeps the sharpest encoding when it already fits', async () => {
    const encode = vi.fn().mockResolvedValue(blobOfSize(300_000))

    expect((await encodeWithinLimit(encode))?.size).toBe(300_000)
    expect(encode).toHaveBeenCalledTimes(1)
    expect(encode).toHaveBeenCalledWith(ENCODINGS[0])
  })

  it('steps down until the photo fits', async () => {
    const encode = vi
      .fn()
      .mockResolvedValueOnce(blobOfSize(MAX_PHOTO_BYTES + 1))
      .mockResolvedValueOnce(blobOfSize(MAX_PHOTO_BYTES + 1))
      .mockResolvedValueOnce(blobOfSize(MAX_PHOTO_BYTES))

    expect((await encodeWithinLimit(encode))?.size).toBe(MAX_PHOTO_BYTES)
    expect(encode.mock.calls.map(([encoding]) => encoding)).toEqual(ENCODINGS.slice(0, 3))
  })

  it('gives up when even the smallest encoding is too big', async () => {
    const encode = vi.fn().mockResolvedValue(blobOfSize(MAX_PHOTO_BYTES + 1))

    expect(await encodeWithinLimit(encode)).toBeNull()
    expect(encode).toHaveBeenCalledTimes(ENCODINGS.length)
  })

  it('never makes a photo larger than it should be', () => {
    for (const { maxEdgePx, quality } of ENCODINGS) {
      expect(maxEdgePx).toBeLessThanOrEqual(1600)
      expect(quality).toBeGreaterThan(0)
      expect(quality).toBeLessThanOrEqual(1)
    }
  })
})

describe('shareGuestPhoto', () => {
  const drawImage = vi.fn()
  const close = vi.fn()
  let encodedSize: number

  beforeEach(() => {
    encodedSize = 200_000
    uploadGuestPhoto.mockReset().mockResolvedValue({ ok: true })
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 4000, height: 3000, close }))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function toBlob(callback) {
      callback(blobOfSize(encodedSize))
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('shrinks a large photo to 1600px on its long side and uploads it as a JPEG', async () => {
    expect(await shareGuestPhoto(new Blob(['raw']))).toEqual({ ok: true })

    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1600, 1200)
    const sent = (uploadGuestPhoto.mock.calls[0][0] as FormData).get('photo') as File
    expect(sent.name).toBe('photo.jpg')
    expect(sent.size).toBe(200_000)
    expect(close).toHaveBeenCalled()
  })

  it('refuses a photo the browser cannot open, without uploading', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('HEIC')))

    expect(await shareGuestPhoto(new Blob(['heic']))).toEqual({ ok: false, reason: 'invalid' })
    expect(uploadGuestPhoto).not.toHaveBeenCalled()
  })

  it('refuses a photo that will not shrink under the limit', async () => {
    encodedSize = MAX_PHOTO_BYTES + 1

    expect(await shareGuestPhoto(new Blob(['huge']))).toEqual({ ok: false, reason: 'invalid' })
    expect(uploadGuestPhoto).not.toHaveBeenCalled()
  })

  it('passes on what the server said', async () => {
    uploadGuestPhoto.mockResolvedValue({ ok: false, reason: 'unavailable' })

    expect(await shareGuestPhoto(new Blob(['raw']))).toEqual({ ok: false, reason: 'unavailable' })
  })

  it('says unavailable when the request itself fails, such as when the guest is offline', async () => {
    uploadGuestPhoto.mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await shareGuestPhoto(new Blob(['raw']))).toEqual({ ok: false, reason: 'unavailable' })
  })
})
