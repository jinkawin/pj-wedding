import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MAX_CHILDREN, MAX_FOLLOWERS, parseRsvp, sendRsvpToSheet, type RsvpInput } from './usecase'

const VALID = {
  name: '  Somchai Jaidee ',
  nickname: 'Chai',
  followersCount: 2,
  childrenCount: 1,
  party: 'bride',
  attendance: 'attending',
  locale: 'th',
}

const RSVP: RsvpInput = {
  name: 'Somchai Jaidee',
  nickname: 'Chai',
  followersCount: 2,
  childrenCount: 1,
  party: 'bride',
  attendance: 'attending',
  locale: 'th',
}
const CONFIG = { url: 'https://script.google.com/macros/s/abc/exec', secret: 's3cret' }

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('parseRsvp', () => {
  it('accepts a complete RSVP and trims the names', () => {
    expect(parseRsvp(VALID)).toEqual(RSVP)
  })

  it.each([
    ['a missing name', { ...VALID, name: '' }],
    ['a blank nickname', { ...VALID, nickname: '   ' }],
    ['a name longer than 100 characters', { ...VALID, name: 'x'.repeat(101) }],
    ['a negative follower count', { ...VALID, followersCount: -1 }],
    ['too many followers', { ...VALID, followersCount: MAX_FOLLOWERS + 1 }],
    ['a fractional follower count', { ...VALID, followersCount: 1.5 }],
    ['a follower count sent as text', { ...VALID, followersCount: '2' }],
    ['a missing children count', { ...VALID, childrenCount: undefined }],
    ['a negative children count', { ...VALID, childrenCount: -1 }],
    ['too many children', { ...VALID, childrenCount: MAX_CHILDREN + 1 }],
    ['a fractional children count', { ...VALID, childrenCount: 0.5 }],
    ['a children count sent as text', { ...VALID, childrenCount: '1' }],
    ['an unknown side', { ...VALID, party: 'both' }],
    ['an empty attendance', { ...VALID, attendance: '' }],
    ['an unknown language', { ...VALID, locale: 'fr' }],
    ['an inherited property name as a choice', { ...VALID, party: 'toString' }],
  ])('rejects %s', (_, input) => {
    expect(parseRsvp(input)).toBeNull()
  })

  it('accepts a guest coming alone', () => {
    expect(parseRsvp({ ...VALID, followersCount: 0 })).toEqual({ ...RSVP, followersCount: 0 })
  })

  it('accepts no children and the most children allowed', () => {
    expect(parseRsvp({ ...VALID, childrenCount: 0 })).toEqual({ ...RSVP, childrenCount: 0 })
    expect(parseRsvp({ ...VALID, childrenCount: MAX_CHILDREN })).toEqual({ ...RSVP, childrenCount: MAX_CHILDREN })
  })

  it('rejects things that are not objects', () => {
    expect(parseRsvp(null)).toBeNull()
    expect(parseRsvp('Somchai')).toBeNull()
  })
})

describe('sendRsvpToSheet', () => {
  let errorLog: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('posts one readable row with the secret and reports success', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: true }))

    await expect(sendRsvpToSheet(RSVP, CONFIG, fetchImpl)).resolves.toBe(true)

    expect(fetchImpl).toHaveBeenCalledTimes(1)
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe(CONFIG.url)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({
      secret: 's3cret',
      name: 'Somchai Jaidee',
      nickname: 'Chai',
      party: 'Bride',
      followersCount: 2,
      childrenCount: 1,
      attendance: 'Attending',
      language: 'Thai',
    })
  })

  it('fails when the script refuses the row', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: false, error: 'unauthorized' }))
    await expect(sendRsvpToSheet(RSVP, CONFIG, fetchImpl)).resolves.toBe(false)
  })

  it('never logs the secret or the guest name', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: false }))
    await sendRsvpToSheet(RSVP, CONFIG, fetchImpl)
    const logged = JSON.stringify(errorLog.mock.calls)
    expect(errorLog).toHaveBeenCalled()
    expect(logged).not.toContain('s3cret')
    expect(logged).not.toContain('Somchai')
  })
})
