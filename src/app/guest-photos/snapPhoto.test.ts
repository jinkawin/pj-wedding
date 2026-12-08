import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_PHOTO_BYTES } from './limits'

const uploadGuestPhoto = vi.fn()
vi.mock('@/app/guest-photos/actions', () => ({ uploadGuestPhoto }))

const { ENCODINGS, SNAP_ASPECT, centerCrop, encodeWithinLimit, sendSnap, snapFrame } = await import('./snapPhoto')

const blobOfSize = (size: number) => new Blob([new Uint8Array(size)], { type: 'image/jpeg' })

describe('centerCrop', () => {
  it('cuts the sides off a wide frame', () => {
    expect(centerCrop(1920, 1080)).toEqual({ x: 240, y: 0, width: 1440, height: 1080 })
  })

  it('cuts the top and bottom off an upright phone frame', () => {
    expect(centerCrop(1080, 1920)).toEqual({ x: 0, y: 555, width: 1080, height: 810 })
  })

  it('keeps a frame that is already 4:3', () => {
    expect(centerCrop(1600, 1200)).toEqual({ x: 0, y: 0, width: 1600, height: 1200 })
  })

  it('always gives a 4:3 area inside the frame', () => {
    for (const [width, height] of [
      [640, 480],
      [1280, 720],
      [720, 1280],
      [3000, 3000],
    ]) {
      const crop = centerCrop(width, height)
      expect(crop.width / crop.height).toBeCloseTo(SNAP_ASPECT, 2)
      expect(crop.x + crop.width).toBeLessThanOrEqual(width)
      expect(crop.y + crop.height).toBeLessThanOrEqual(height)
    }
  })
})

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
      .mockResolvedValueOnce(blobOfSize(MAX_PHOTO_BYTES))

    expect((await encodeWithinLimit(encode))?.size).toBe(MAX_PHOTO_BYTES)
    expect(encode.mock.calls.map(([encoding]) => encoding)).toEqual(ENCODINGS.slice(0, 2))
  })

  it('gives up when even the smallest encoding is too big', async () => {
    const encode = vi.fn().mockResolvedValue(blobOfSize(MAX_PHOTO_BYTES + 1))

    expect(await encodeWithinLimit(encode)).toBeNull()
    expect(encode).toHaveBeenCalledTimes(ENCODINGS.length)
  })
})

describe('snapFrame', () => {
  const drawImage = vi.fn()
  const translate = vi.fn()
  const scale = vi.fn()
  const canvasSizes: Array<[number, number]> = []
  let encodedSize: number

  const videoOf = (videoWidth: number, videoHeight: number) =>
    Object.defineProperties(document.createElement('video'), {
      videoWidth: { value: videoWidth },
      videoHeight: { value: videoHeight },
    })

  beforeEach(() => {
    encodedSize = 250_000
    canvasSizes.length = 0
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage, translate, scale } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function toBlob(this: HTMLCanvasElement, callback) {
      canvasSizes.push([this.width, this.height])
      callback(blobOfSize(encodedSize))
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    drawImage.mockReset()
    translate.mockReset()
    scale.mockReset()
  })

  it('takes the middle 4:3 of the frame as a 1600×1200 JPEG', async () => {
    const video = videoOf(2560, 1440)

    expect((await snapFrame(video, false))?.size).toBe(250_000)
    expect(drawImage).toHaveBeenCalledWith(video, 320, 0, 1920, 1440, 0, 0, 1600, 1200)
    expect(canvasSizes).toEqual([[1600, 1200]])
    expect(scale).not.toHaveBeenCalled()
  })

  it('never enlarges a small camera frame', async () => {
    await snapFrame(videoOf(640, 480), false)

    expect(canvasSizes).toEqual([[640, 480]])
  })

  it('saves a selfie mirrored, the way the guest saw it', async () => {
    await snapFrame(videoOf(1600, 1200), true)

    expect(translate).toHaveBeenCalledWith(1600, 0)
    expect(scale).toHaveBeenCalledWith(-1, 1)
  })

  it('returns nothing before the camera shows a frame', async () => {
    expect(await snapFrame(videoOf(0, 0), false)).toBeNull()
    expect(drawImage).not.toHaveBeenCalled()
  })

  it('returns nothing when the photo cannot be made small enough', async () => {
    encodedSize = MAX_PHOTO_BYTES + 1

    expect(await snapFrame(videoOf(1600, 1200), false)).toBeNull()
  })
})

describe('sendSnap', () => {
  beforeEach(() => {
    uploadGuestPhoto.mockReset().mockResolvedValue({ ok: true })
  })

  it('sends the photo with the nickname', async () => {
    const jpeg = blobOfSize(1000)

    expect(await sendSnap(jpeg, 'Ploy')).toEqual({ ok: true })
    const formData = uploadGuestPhoto.mock.calls[0][0] as FormData
    expect(formData.get('nickname')).toBe('Ploy')
    expect((formData.get('photo') as File).size).toBe(1000)
  })

  it('passes on what the server answered', async () => {
    uploadGuestPhoto.mockResolvedValue({ ok: false, reason: 'invalid' })

    expect(await sendSnap(blobOfSize(10), 'Ploy')).toEqual({ ok: false, reason: 'invalid' })
  })

  it('says unavailable when the server cannot be reached', async () => {
    uploadGuestPhoto.mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await sendSnap(blobOfSize(10), 'Ploy')).toEqual({ ok: false, reason: 'unavailable' })
  })
})
