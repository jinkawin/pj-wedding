import { describe, expect, it, vi } from 'vitest'
import { MAX_PHOTO_BYTES } from './limits'
import { fetchWallPhotos, readPhotoBytes, sendPhotoToDrive } from './usecase'

const config = { url: 'https://script.example/exec', secret: 's3cret' }
const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])

const replyWith = (body: unknown) =>
  vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }))

describe('readPhotoBytes', () => {
  it('accepts a JPEG', async () => {
    expect(await readPhotoBytes(new File([jpegBytes], 'photo.jpg', { type: 'image/jpeg' }))).toEqual(jpegBytes)
  })

  it('refuses a file that only claims to be a JPEG', async () => {
    expect(await readPhotoBytes(new File(['<svg/>'], 'photo.jpg', { type: 'image/jpeg' }))).toBeNull()
  })

  it('refuses a photo over the size limit', async () => {
    const big = new Uint8Array(MAX_PHOTO_BYTES + 1)
    big.set(jpegBytes)
    expect(await readPhotoBytes(new File([big], 'photo.jpg'))).toBeNull()
  })

  it('accepts a photo exactly at the size limit', async () => {
    const atLimit = new Uint8Array(MAX_PHOTO_BYTES)
    atLimit.set(jpegBytes)
    expect(await readPhotoBytes(new File([atLimit], 'photo.jpg'))).toHaveLength(MAX_PHOTO_BYTES)
  })

  it.each([null, 'text', new File([], 'empty.jpg')])('refuses %j', async (value) => {
    expect(await readPhotoBytes(value)).toBeNull()
  })
})

describe('sendPhotoToDrive', () => {
  it('sends the photo as base64 with the uploader and the secret', async () => {
    const fetchImpl = replyWith({ ok: true })

    expect(await sendPhotoToDrive(jpegBytes, '  Somchai  ', config, fetchImpl)).toBe(true)
    const body = JSON.parse(String(fetchImpl.mock.calls[0][1]?.body))
    expect(body).toEqual({
      type: 'photo-upload',
      image: Buffer.from(jpegBytes).toString('base64'),
      uploader: 'Somchai',
      secret: 's3cret',
    })
  })

  it('cuts a very long uploader name', async () => {
    const fetchImpl = replyWith({ ok: true })
    await sendPhotoToDrive(jpegBytes, 'x'.repeat(500), config, fetchImpl)

    expect(JSON.parse(String(fetchImpl.mock.calls[0][1]?.body)).uploader).toHaveLength(100)
  })

  it('reports a refusal from the script', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await sendPhotoToDrive(jpegBytes, 'Guest', config, replyWith({ ok: false }))).toBe(false)
  })
})

describe('fetchWallPhotos', () => {
  it('keeps only entries that look like Drive file IDs', async () => {
    const fetchImpl = replyWith({ ok: true, photos: ['1AbC-def_GHIjklmno', '../etc', 42, 'short'] })

    expect(await fetchWallPhotos(config, fetchImpl)).toEqual([{ id: '1AbC-def_GHIjklmno' }])
  })

  it('gives an empty list when the script answers without photos', async () => {
    expect(await fetchWallPhotos(config, replyWith({ ok: true }))).toEqual([])
  })

  it('gives null, not an empty wall, when the script cannot be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new Error('offline'))

    expect(await fetchWallPhotos(config, fetchImpl)).toBeNull()
  })

  it('asks for the wall list with the secret', async () => {
    const fetchImpl = replyWith({ ok: true, photos: [] })
    await fetchWallPhotos(config, fetchImpl)

    expect(JSON.parse(String(fetchImpl.mock.calls[0][1]?.body))).toEqual({ type: 'photo-list', secret: 's3cret' })
  })
})
