// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { inviteTokenForId, isInviteId, lookupInviteId, parseLookupReply } from './inviteLookup'
import { readInvite, readInviteSecret } from './inviteToken'

const ENV = {
  RSVP_SHEET_SCRIPT_URL: 'https://script.google.com/macros/s/abc/exec',
  RSVP_SHEET_SECRET: 'sheet-secret',
  INVITE_TOKEN_SECRET: 'x'.repeat(40),
}
const CONFIG = { url: ENV.RSVP_SHEET_SCRIPT_URL, secret: ENV.RSVP_SHEET_SECRET }

const sheetAnswer = (body: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } }))

const FOUND = { ok: true, found: true, nameOnCard: 'คุณยายสมศรี', language: 'th', elder: true }

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('isInviteId', () => {
  it('accepts the IDs the sheet makes and rejects anything else', () => {
    expect(isInviteId('k7Qm2xPa')).toBe(true)
    expect(isInviteId('abc')).toBe(false)
    expect(isInviteId('../admin')).toBe(false)
    expect(isInviteId('k7Qm2x Pa')).toBe(false)
  })
})

describe('parseLookupReply', () => {
  it('reads the name on the card, the language and the elder flag', () => {
    expect(parseLookupReply(FOUND)).toEqual({ guestName: 'คุณยายสมศรี', locale: 'th', elder: true })
  })

  it('reads EN and TH in any case, and falls back to English for anything else', () => {
    expect(parseLookupReply({ ...FOUND, language: 'EN' })?.locale).toBe('en')
    expect(parseLookupReply({ ...FOUND, language: ' Th ' })?.locale).toBe('th')
    expect(parseLookupReply({ ...FOUND, language: '' })?.locale).toBe('en')
    expect(parseLookupReply({ ...FOUND, language: 'french' })?.locale).toBe('en')
  })

  it('only turns elder-friendly mode on for a true flag', () => {
    expect(parseLookupReply({ ...FOUND, elder: false })?.elder).toBe(false)
    expect(parseLookupReply({ ...FOUND, elder: 'TRUE' })?.elder).toBe(false)
  })

  it('finds no guest for an unknown ID or a row without a name on the card', () => {
    expect(parseLookupReply({ ok: true, found: false })).toBeNull()
    expect(parseLookupReply({ ...FOUND, nameOnCard: '   ' })).toBeNull()
  })
})

describe('lookupInviteId', () => {
  it('asks the sheet about the ID', async () => {
    const fetchImpl = sheetAnswer(FOUND)
    await expect(lookupInviteId('k7Qm2xPa', CONFIG, fetchImpl)).resolves.toEqual({
      guestName: 'คุณยายสมศรี',
      locale: 'th',
      elder: true,
    })
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({
      type: 'invite-lookup',
      id: 'k7Qm2xPa',
      secret: 'sheet-secret',
    })
  })

  it('never asks the sheet about something that is not an ID', async () => {
    const fetchImpl = sheetAnswer(FOUND)
    await expect(lookupInviteId('../admin', CONFIG, fetchImpl)).resolves.toBeNull()
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('finds no guest when the sheet cannot be reached', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('fetch failed'))
    await expect(lookupInviteId('k7Qm2xPa', CONFIG, fetchImpl)).resolves.toBeNull()
  })
})

describe('inviteTokenForId', () => {
  it('signs a token that reads back as the guest in the sheet', async () => {
    const token = await inviteTokenForId('k7Qm2xPa', ENV, sheetAnswer(FOUND))
    expect(token).not.toBeNull()
    await expect(readInvite(token ?? undefined, readInviteSecret(ENV))).resolves.toEqual({
      guestName: 'คุณยายสมศรี',
      locale: 'th',
      elder: true,
    })
  })

  it('gives no token for an ID the guest lists do not have', async () => {
    await expect(inviteTokenForId('k7Qm2xPa', ENV, sheetAnswer({ ok: true, found: false }))).resolves.toBeNull()
  })

  it('gives no token, and asks nothing, when the site is not set up for short links', async () => {
    for (const missing of ['RSVP_SHEET_SCRIPT_URL', 'RSVP_SHEET_SECRET', 'INVITE_TOKEN_SECRET']) {
      const fetchImpl = sheetAnswer(FOUND)
      await expect(inviteTokenForId('k7Qm2xPa', { ...ENV, [missing]: undefined }, fetchImpl)).resolves.toBeNull()
      expect(fetchImpl).not.toHaveBeenCalled()
    }
  })
})
