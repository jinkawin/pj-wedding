import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchBlessings, sendBlessingToDrive } from './usecase'

const config = { url: 'https://script.example/exec', secret: 's3cret' }
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])

const replyWith = (body: unknown) => vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body)))
const sentBody = (fetchImpl: ReturnType<typeof replyWith>) => JSON.parse(String(fetchImpl.mock.calls[0][1]?.body))

afterEach(() => vi.restoreAllMocks())

describe('sendBlessingToDrive', () => {
  it('sends the drawing as base64 and gives back the saved file', async () => {
    const fetchImpl = replyWith({ ok: true, id: '1AbC-def_GHIjklmno' })

    expect(await sendBlessingToDrive(JPEG, config, fetchImpl)).toEqual({ id: '1AbC-def_GHIjklmno' })
    expect(sentBody(fetchImpl)).toEqual({
      type: 'blessing-upload',
      image: Buffer.from(JPEG).toString('base64'),
      secret: 's3cret',
    })
  })

  it('counts a reply without a file ID as not saved, since an outdated script took it for an RSVP', async () => {
    expect(await sendBlessingToDrive(JPEG, config, replyWith({ ok: true }))).toBeNull()
  })

  it('reports a refusal from the script', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await sendBlessingToDrive(JPEG, config, replyWith({ ok: false }))).toBeNull()
  })
})

describe('fetchBlessings', () => {
  it('keeps the order the script gave and drops anything that is not a Drive file ID', async () => {
    const fetchImpl = replyWith({ ok: true, photos: ['newestBlessing', '../etc', 'olderBlessing'] })

    expect(await fetchBlessings(config, fetchImpl)).toEqual([{ id: 'newestBlessing' }, { id: 'olderBlessing' }])
    expect(sentBody(fetchImpl)).toEqual({ type: 'blessing-list', secret: 's3cret' })
  })

  it('gives null, not an empty list, when the script cannot be reached', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(await fetchBlessings(config, vi.fn<typeof fetch>().mockRejectedValue(new Error('offline')))).toBeNull()
  })
})
