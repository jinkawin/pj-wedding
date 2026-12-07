// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { postToSheet, readSheetConfig } from '@/libs/googleSheet'

const CONFIG = { url: 'https://script.google.com/macros/s/abc/exec', secret: 's3cret' }
const PAYLOAD = { name: 'Somchai Jaidee' }

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('readSheetConfig', () => {
  it('needs both the script URL and the secret', () => {
    expect(readSheetConfig({ RSVP_SHEET_SCRIPT_URL: CONFIG.url, RSVP_SHEET_SECRET: CONFIG.secret })).toEqual(CONFIG)
    expect(readSheetConfig({ RSVP_SHEET_SCRIPT_URL: CONFIG.url })).toBeNull()
    expect(readSheetConfig({ RSVP_SHEET_SECRET: CONFIG.secret })).toBeNull()
    expect(readSheetConfig({ RSVP_SHEET_SCRIPT_URL: ' ', RSVP_SHEET_SECRET: CONFIG.secret })).toBeNull()
  })
})

describe('postToSheet', () => {
  let errorLog: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('posts the payload with the secret and returns the script reply', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: true, saved: 1 }))

    await expect(postToSheet(PAYLOAD, CONFIG, 'test', fetchImpl)).resolves.toEqual({ ok: true, saved: 1 })

    expect(fetchImpl).toHaveBeenCalledTimes(1)
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe(CONFIG.url)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ secret: 's3cret', name: 'Somchai Jaidee' })
  })

  it.each([
    ['the script refuses', () => jsonResponse({ ok: false, error: 'unauthorized' })],
    ['the answer is an HTTP error', () => jsonResponse({}, 500)],
    ['the answer is not JSON, such as a Google sign-in page', () => new Response('<html>Sign in</html>', { status: 200 })],
    ['the answer is JSON but not an object', () => jsonResponse(true)],
  ])('returns null when %s', async (_, answer) => {
    const fetchImpl = vi.fn().mockResolvedValue(answer())
    await expect(postToSheet(PAYLOAD, CONFIG, 'test', fetchImpl)).resolves.toBeNull()
  })

  it('returns null when the network is down or times out', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new DOMException('The operation timed out.', 'TimeoutError'))
    await expect(postToSheet(PAYLOAD, CONFIG, 'test', fetchImpl)).resolves.toBeNull()
  })

  it('logs problems under the tag without the secret or the payload', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({}, 500))
    await postToSheet(PAYLOAD, CONFIG, 'test', fetchImpl)
    const logged = JSON.stringify(errorLog.mock.calls)
    expect(logged).toContain('[test]')
    expect(logged).not.toContain('s3cret')
    expect(logged).not.toContain('Somchai')
  })
})
