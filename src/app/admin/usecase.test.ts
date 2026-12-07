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
import { SignJWT } from 'jose'
import { readInviteSecret, signInviteToken, type Guest } from '@/libs/inviteToken'

const secret = readInviteSecret({ INVITE_TOKEN_SECRET: 'a-test-secret-that-is-at-least-32-characters-long' })!
const otherSecret = readInviteSecret({ INVITE_TOKEN_SECRET: 'a-different-secret-that-is-also-32-characters' })!
const SHEET = { url: 'https://script.google.com/macros/s/abc/exec', secret: 's3cret' }
const LINK = { guestName: 'Somchai Jaidee', locale: 'en', elder: false, url: 'https://example.com/?invite=abc' } as const

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ guestName: `Guest ${index + 1}`, locale: 'en', elder: false }))

const inviteUrl = async (guest: Guest, signingSecret = secret) =>
  `https://example.com/?invite=${encodeURIComponent(await signInviteToken(guest, signingSecret))}`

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

describe('parseSaveLinksRequest', () => {
  it('accepts a password and links with trimmed names and their languages', () => {
    const laoLink = { guestName: 'Khun Noy', locale: 'lo', elder: true, url: 'https://example.com/?invite=def' }
    expect(parseSaveLinksRequest({ password: 'pw', links: [{ ...LINK, guestName: ' Somchai Jaidee ' }, laoLink] })).toEqual({
      password: 'pw',
      links: [LINK, laoLink],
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
    ['a link in a language the site no longer offers', [LINK, { ...LINK, locale: 'jp' }]],
    ['a link without a language', [{ guestName: LINK.guestName, elder: false, url: LINK.url }]],
    ['a link without an elder choice', [{ guestName: LINK.guestName, locale: 'en', url: LINK.url }]],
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
  const somchai: Guest = { guestName: 'Somchai', locale: 'en', elder: false }

  it('accepts a link this server signed for that guest and language', async () => {
    const guest: Guest = { guestName: 'คุณสมหญิง ใจดี', locale: 'lo', elder: true }
    expect(await isGenuineInviteLink({ ...guest, url: await inviteUrl(guest) }, secret)).toBe(true)
  })

  it('accepts an http link with a base path, as on a local dev server', async () => {
    const url = (await inviteUrl(somchai)).replace('https://example.com/', 'http://localhost:3000/wedding/')
    expect(await isGenuineInviteLink({ ...somchai, url }, secret)).toBe(true)
  })

  it('rejects a link made for another guest', async () => {
    expect(await isGenuineInviteLink({ ...somchai, guestName: 'Mallory', url: await inviteUrl(somchai) }, secret)).toBe(false)
  })

  it('rejects a link made for the same guest in another language', async () => {
    const url = await inviteUrl({ guestName: 'Somchai', locale: 'th', elder: false })
    expect(await isGenuineInviteLink({ ...somchai, url }, secret)).toBe(false)
  })

  it('rejects a link whose elder choice differs from the one claimed', async () => {
    const elderUrl = await inviteUrl({ ...somchai, elder: true })
    expect(await isGenuineInviteLink({ ...somchai, url: elderUrl }, secret)).toBe(false)
    expect(await isGenuineInviteLink({ ...somchai, elder: true, url: await inviteUrl(somchai) }, secret)).toBe(false)
  })

  it('rejects a link from before links carried a language', async () => {
    const token = await new SignJWT({ name: 'Somchai' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().sign(secret)
    expect(await isGenuineInviteLink({ ...somchai, url: `https://example.com/?invite=${token}` }, secret)).toBe(false)
  })

  it('rejects a link whose token was changed or signed with another secret', async () => {
    const [header, , signature] = (await signInviteToken(somchai, secret)).split('.')
    const forgedPayload = Buffer.from(JSON.stringify({ name: 'Mallory', lang: 'en', iat: 1 })).toString('base64url')
    const forged = `https://example.com/?invite=${[header, forgedPayload, signature].join('.')}`

    expect(await isGenuineInviteLink({ ...somchai, guestName: 'Mallory', url: forged }, secret)).toBe(false)
    expect(await isGenuineInviteLink({ ...somchai, url: await inviteUrl(somchai, otherSecret) }, secret)).toBe(false)
  })

  it('rejects a link that is not http or https', async () => {
    const url = (await inviteUrl(somchai)).replace('https:', 'javascript:')
    expect(await isGenuineInviteLink({ ...somchai, url }, secret)).toBe(false)
  })

  it('rejects text that is not a URL, or a URL with no invite', async () => {
    expect(await isGenuineInviteLink({ ...somchai, url: 'not a url' }, secret)).toBe(false)
    expect(await isGenuineInviteLink({ ...somchai, url: 'https://example.com/' }, secret)).toBe(false)
  })
})

describe('sendInviteLinksToSheet', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('posts the links as invite links, in words for people, and reports how many were saved', async () => {
    const links = [LINK, { guestName: 'คุณสมหญิง', locale: 'lo', elder: true, url: 'https://example.com/?invite=def' } as const]
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: true, saved: 2 }))

    await expect(sendInviteLinksToSheet(links, SHEET, fetchImpl)).resolves.toEqual({ ok: true, saved: 2 })

    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe(SHEET.url)
    expect(JSON.parse(init.body)).toEqual({
      secret: 's3cret',
      type: 'invite-links',
      links: [
        { guestName: 'Somchai Jaidee', language: 'English', elderFriendly: 'No', url: 'https://example.com/?invite=abc' },
        { guestName: 'คุณสมหญิง', language: 'Lao', elderFriendly: 'Yes', url: 'https://example.com/?invite=def' },
      ],
    })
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
