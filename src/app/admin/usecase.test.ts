// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MAX_INVITES_PER_BATCH, MAX_LINKS_PER_SAVE } from '@/app/admin/limits'
import {
  isAdminPassword,
  isGenuineInviteLink,
  parseInviteBatchRequest,
  parseSaveLinksRequest,
  readAdminPassword,
  sendInviteLinksToSheet,
} from '@/app/admin/usecase'
import { readInviteSecret, signInviteToken } from '@/libs/inviteToken'

const secret = readInviteSecret({ INVITE_TOKEN_SECRET: 'a-test-secret-that-is-at-least-32-characters-long' })!
const otherSecret = readInviteSecret({ INVITE_TOKEN_SECRET: 'a-different-secret-that-is-also-32-characters' })!
const SHEET = { url: 'https://script.google.com/macros/s/abc/exec', secret: 's3cret' }
const LINK = { guestName: 'Somchai Jaidee', url: 'https://example.com/?invite=abc' }

const names = (count: number) => Array.from({ length: count }, (_, index) => `Guest ${index + 1}`)

const inviteUrl = async (guestName: string, signingSecret = secret) =>
  `https://example.com/?invite=${encodeURIComponent(await signInviteToken(guestName, signingSecret))}`

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('parseInviteBatchRequest', () => {
  it('accepts a password and trimmed guest names in the order typed', () => {
    expect(parseInviteBatchRequest({ password: 'open sesame', guestNames: ['  Somchai Jaidee  ', 'คุณสมหญิง'] })).toEqual({
      password: 'open sesame',
      guestNames: ['Somchai Jaidee', 'คุณสมหญิง'],
    })
  })

  it(`accepts 1 to ${MAX_INVITES_PER_BATCH} names`, () => {
    expect(parseInviteBatchRequest({ password: 'pw', guestNames: names(1) })?.guestNames).toHaveLength(1)
    expect(parseInviteBatchRequest({ password: 'pw', guestNames: names(MAX_INVITES_PER_BATCH) })?.guestNames).toHaveLength(
      MAX_INVITES_PER_BATCH,
    )
  })

  it.each([
    ['no names', []],
    [`${MAX_INVITES_PER_BATCH + 1} names`, names(MAX_INVITES_PER_BATCH + 1)],
    ['a blank name among good ones', ['Somchai', '   ']],
    ['a name longer than 100 characters', ['Somchai', 'x'.repeat(101)]],
    ['a name that is not text', ['Somchai', 42]],
    ['names that are not a list', 'Somchai'],
    ['missing names', undefined],
  ])('rejects the whole request for %s', (_, guestNames) => {
    expect(parseInviteBatchRequest({ password: 'pw', guestNames })).toBeNull()
  })

  it('rejects a missing or empty password', () => {
    expect(parseInviteBatchRequest({ guestNames: ['Somchai'] })).toBeNull()
    expect(parseInviteBatchRequest({ password: '', guestNames: ['Somchai'] })).toBeNull()
    expect(parseInviteBatchRequest({ password: 42, guestNames: ['Somchai'] })).toBeNull()
  })

  it('rejects anything that is not an object', () => {
    expect(parseInviteBatchRequest(null)).toBeNull()
    expect(parseInviteBatchRequest(['Somchai'])).toBeNull()
  })
})

describe('parseSaveLinksRequest', () => {
  it('accepts a password and links with trimmed names', () => {
    expect(parseSaveLinksRequest({ password: 'pw', links: [{ ...LINK, guestName: ' Somchai Jaidee ' }] })).toEqual({
      password: 'pw',
      links: [LINK],
    })
  })

  it(`accepts up to ${MAX_LINKS_PER_SAVE} links`, () => {
    const links = Array.from({ length: MAX_LINKS_PER_SAVE }, () => LINK)
    expect(parseSaveLinksRequest({ password: 'pw', links })?.links).toHaveLength(MAX_LINKS_PER_SAVE)
  })

  it.each([
    ['no links', []],
    [`${MAX_LINKS_PER_SAVE + 1} links`, Array.from({ length: MAX_LINKS_PER_SAVE + 1 }, () => LINK)],
    ['a link without a URL', [LINK, { guestName: 'Somchai' }]],
    ['a link with a blank name', [{ ...LINK, guestName: ' ' }]],
    ['a URL longer than 2000 characters', [{ ...LINK, url: `https://example.com/?invite=${'a'.repeat(2000)}` }]],
    ['a link that is not an object', ['https://example.com/?invite=abc']],
    ['links that are not a list', LINK],
  ])('rejects %s', (_, links) => {
    expect(parseSaveLinksRequest({ password: 'pw', links })).toBeNull()
  })

  it('rejects a missing password', () => {
    expect(parseSaveLinksRequest({ links: [LINK] })).toBeNull()
    expect(parseSaveLinksRequest({ password: '', links: [LINK] })).toBeNull()
  })
})

describe('isGenuineInviteLink', () => {
  it('accepts a link this server signed for that guest', async () => {
    const guestName = 'คุณสมหญิง ใจดี'
    expect(await isGenuineInviteLink({ guestName, url: await inviteUrl(guestName) }, secret)).toBe(true)
  })

  it('accepts an http link with a base path, as on a local dev server', async () => {
    const url = (await inviteUrl('Somchai')).replace('https://example.com/', 'http://localhost:3000/wedding/')
    expect(await isGenuineInviteLink({ guestName: 'Somchai', url }, secret)).toBe(true)
  })

  it('rejects a link made for another guest', async () => {
    expect(await isGenuineInviteLink({ guestName: 'Mallory', url: await inviteUrl('Somchai') }, secret)).toBe(false)
  })

  it('rejects a link whose token was changed or signed with another secret', async () => {
    const [header, , signature] = (await signInviteToken('Somchai', secret)).split('.')
    const forgedPayload = Buffer.from(JSON.stringify({ name: 'Mallory', iat: 1 })).toString('base64url')
    const forged = `https://example.com/?invite=${[header, forgedPayload, signature].join('.')}`

    expect(await isGenuineInviteLink({ guestName: 'Mallory', url: forged }, secret)).toBe(false)
    expect(await isGenuineInviteLink({ guestName: 'Somchai', url: await inviteUrl('Somchai', otherSecret) }, secret)).toBe(false)
  })

  it('rejects a link that is not http or https', async () => {
    const url = (await inviteUrl('Somchai')).replace('https:', 'javascript:')
    expect(await isGenuineInviteLink({ guestName: 'Somchai', url }, secret)).toBe(false)
  })

  it('rejects text that is not a URL, or a URL with no invite', async () => {
    expect(await isGenuineInviteLink({ guestName: 'Somchai', url: 'not a url' }, secret)).toBe(false)
    expect(await isGenuineInviteLink({ guestName: 'Somchai', url: 'https://example.com/' }, secret)).toBe(false)
  })
})

describe('sendInviteLinksToSheet', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('posts the links as invite links and reports how many were saved', async () => {
    const links = [LINK, { guestName: 'คุณสมหญิง', url: 'https://example.com/?invite=def' }]
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: true, saved: 2 }))

    await expect(sendInviteLinksToSheet(links, SHEET, fetchImpl)).resolves.toEqual({ ok: true, saved: 2 })

    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe(SHEET.url)
    expect(JSON.parse(init.body)).toEqual({ secret: 's3cret', type: 'invite-links', links })
  })

  it('reports an out-of-date script when the reply does not count every link', async () => {
    // A script from before invite links answers a plain { ok: true }.
    const oldScript = vi.fn().mockResolvedValue(jsonResponse({ ok: true }))
    await expect(sendInviteLinksToSheet([LINK], SHEET, oldScript)).resolves.toEqual({ ok: false, reason: 'outdated-script' })

    const shortCount = vi.fn().mockResolvedValue(jsonResponse({ ok: true, saved: 1 }))
    await expect(sendInviteLinksToSheet([LINK, LINK], SHEET, shortCount)).resolves.toEqual({
      ok: false,
      reason: 'outdated-script',
    })
  })

  it('reports the sheet unavailable when the script refuses or cannot be reached', async () => {
    const refused = vi.fn().mockResolvedValue(jsonResponse({ ok: false, error: 'unauthorized' }))
    await expect(sendInviteLinksToSheet([LINK], SHEET, refused)).resolves.toEqual({ ok: false, reason: 'unavailable' })

    const offline = vi.fn().mockRejectedValue(new TypeError('fetch failed'))
    await expect(sendInviteLinksToSheet([LINK], SHEET, offline)).resolves.toEqual({ ok: false, reason: 'unavailable' })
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
