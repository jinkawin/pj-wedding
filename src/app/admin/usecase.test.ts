// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MAX_INVITES_PER_BATCH } from '@/app/admin/limits'
import {
  fillGuestListLinks,
  isAdminPassword,
  parseFillLinksRequest,
  parseInviteBatchRequest,
  readAdminPassword,
} from '@/app/admin/usecase'

const SHEET = { url: 'https://script.google.com/macros/s/abc/exec', secret: 's3cret' }

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ guestName: `Guest ${index + 1}`, locale: 'en', elder: false }))

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('parseInviteBatchRequest', () => {
  it('accepts a password and guests with trimmed names, languages and elder choices, in the order typed', () => {
    expect(
      parseInviteBatchRequest({
        password: 'open sesame',
        guests: [
          { guestName: '  Somchai Jaidee  ', locale: 'en', elder: false },
          { guestName: 'คุณสมหญิง', locale: 'th', elder: true },
          { guestName: 'Khun Noy', locale: 'lo', elder: false },
        ],
      }),
    ).toEqual({
      password: 'open sesame',
      guests: [
        { guestName: 'Somchai Jaidee', locale: 'en', elder: false },
        { guestName: 'คุณสมหญิง', locale: 'th', elder: true },
        { guestName: 'Khun Noy', locale: 'lo', elder: false },
      ],
    })
  })

  it(`accepts 1 to ${MAX_INVITES_PER_BATCH} guests`, () => {
    expect(parseInviteBatchRequest({ password: 'pw', guests: guests(1) })?.guests).toHaveLength(1)
    expect(parseInviteBatchRequest({ password: 'pw', guests: guests(MAX_INVITES_PER_BATCH) })?.guests).toHaveLength(
      MAX_INVITES_PER_BATCH,
    )
  })

  const somchai = { guestName: 'Somchai', locale: 'en', elder: false }

  it.each([
    ['no guests', []],
    [`${MAX_INVITES_PER_BATCH + 1} guests`, guests(MAX_INVITES_PER_BATCH + 1)],
    ['a blank name among good ones', [somchai, { guestName: '   ', locale: 'en' }]],
    ['a name longer than 100 characters', [somchai, { guestName: 'x'.repeat(101), locale: 'en' }]],
    ['a name that is not text', [somchai, { guestName: 42, locale: 'en' }]],
    ['a language the site no longer offers', [somchai, { guestName: 'Khun Noy', locale: 'jp' }]],
    ['an inherited object key as the language', [somchai, { guestName: 'Khun Noy', locale: 'constructor' }]],
    ['a guest without a language', [somchai, { guestName: 'Khun Noy', elder: false }]],
    ['a guest without an elder choice', [somchai, { guestName: 'Khun Noy', locale: 'en' }]],
    ['an elder choice that is not true or false', [somchai, { guestName: 'Khun Noy', locale: 'en', elder: 'yes' }]],
    ['a bare name instead of a guest', [somchai, 'Khun Noy']],
    ['guests that are not a list', somchai],
    ['missing guests', undefined],
  ])('rejects the whole request for %s', (_, guestList) => {
    expect(parseInviteBatchRequest({ password: 'pw', guests: guestList })).toBeNull()
  })

  it('rejects a missing or empty password', () => {
    expect(parseInviteBatchRequest({ guests: [somchai] })).toBeNull()
    expect(parseInviteBatchRequest({ password: '', guests: [somchai] })).toBeNull()
    expect(parseInviteBatchRequest({ password: 42, guests: [somchai] })).toBeNull()
  })

  it('rejects anything that is not an object', () => {
    expect(parseInviteBatchRequest(null)).toBeNull()
    expect(parseInviteBatchRequest([somchai])).toBeNull()
  })
})

describe('parseFillLinksRequest', () => {
  it('accepts a password and keeps nothing else', () => {
    expect(parseFillLinksRequest({ password: 'open sesame' })).toEqual({ password: 'open sesame' })
    expect(parseFillLinksRequest({ password: 'pw', guests: guests(1) })).toEqual({ password: 'pw' })
  })

  it.each([
    ['no password', {}],
    ['an empty password', { password: '' }],
    ['a password that is not text', { password: 42 }],
    ['null', null],
    ['a bare password', 'open sesame'],
  ])('rejects %s', (_, raw) => {
    expect(parseFillLinksRequest(raw)).toBeNull()
  })
})

describe('fillGuestListLinks', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('asks the sheet script to make the guest-list links and reports how many it made and which tabs it missed', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: true, made: 75, missingTabs: ['groom-list'] }))

    await expect(fillGuestListLinks(SHEET, fetchImpl)).resolves.toEqual({ ok: true, made: 75, missingTabs: ['groom-list'] })

    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe(SHEET.url)
    expect(JSON.parse(init.body)).toEqual({ secret: 's3cret', type: 'make-invite-links' })
  })

  it('reports no missing tabs when the reply lists none', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: true, made: 0 }))

    await expect(fillGuestListLinks(SHEET, fetchImpl)).resolves.toEqual({ ok: true, made: 0, missingTabs: [] })
  })

  it.each([
    // A script from before this button saves the request as an RSVP row and answers a plain { ok: true }.
    ['a reply without a count', { ok: true }],
    ['a count that is not a number', { ok: true, made: '3' }],
    ['a negative count', { ok: true, made: -1 }],
    ['a count that is not whole', { ok: true, made: 1.5 }],
    ['missing tabs that are not a list of names', { ok: true, made: 1, missingTabs: 'groom-list' }],
  ])('reports an out-of-date script for %s', async (_, reply) => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(reply))

    await expect(fillGuestListLinks(SHEET, fetchImpl)).resolves.toEqual({ ok: false, reason: 'outdated-script' })
  })

  it('reports the sheet unavailable when the script refuses or cannot be reached', async () => {
    const refused = vi.fn().mockResolvedValue(jsonResponse({ ok: false, error: 'unauthorized' }))
    await expect(fillGuestListLinks(SHEET, refused)).resolves.toEqual({ ok: false, reason: 'unavailable' })

    const offline = vi.fn().mockRejectedValue(new TypeError('fetch failed'))
    await expect(fillGuestListLinks(SHEET, offline)).resolves.toEqual({ ok: false, reason: 'unavailable' })
  })
})

describe('readAdminPassword', () => {
  it('reads the password from the environment', () => {
    expect(readAdminPassword({ ADMIN_PASSWORD: 'open sesame' })).toBe('open sesame')
  })

  it('returns null when the password is unset or blank', () => {
    expect(readAdminPassword({})).toBeNull()
    expect(readAdminPassword({ ADMIN_PASSWORD: '  ' })).toBeNull()
  })
})

describe('isAdminPassword', () => {
  it('matches the same password', () => {
    expect(isAdminPassword('open sesame', 'open sesame')).toBe(true)
  })

  it('rejects a different password of the same length', () => {
    expect(isAdminPassword('open sesamE', 'open sesame')).toBe(false)
  })

  it('rejects passwords of different lengths without throwing', () => {
    expect(isAdminPassword('open', 'open sesame')).toBe(false)
    expect(isAdminPassword('open sesame and more', 'open sesame')).toBe(false)
  })
})
