// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { SignJWT } from 'jose'
import { readInvite, readInviteSecret, signInviteToken } from '@/libs/inviteToken'

const SECRET_TEXT = 'a-test-secret-that-is-at-least-32-characters-long'
const secret = readInviteSecret({ INVITE_TOKEN_SECRET: SECRET_TEXT })!
const otherSecret = readInviteSecret({ INVITE_TOKEN_SECRET: 'a-different-secret-that-is-also-32-characters' })!

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

const signGuest = (guestName: string, signingSecret = secret) => signInviteToken({ guestName, locale: 'en' }, signingSecret)

/** The guest name the token shows, or null when it shows none. */
const readName = async (token: string) => (await readInvite(token, secret))?.guestName ?? null

const signClaims = (claims: Record<string, unknown>, alg = 'HS256') =>
  new SignJWT(claims).setProtectedHeader({ alg }).setIssuedAt().sign(secret)

describe('readInviteSecret', () => {
  it('accepts a secret of 32 characters or more', () => {
    expect(readInviteSecret({ INVITE_TOKEN_SECRET: 'x'.repeat(32) })).not.toBeNull()
  })

  it('rejects a missing, blank or short secret', () => {
    expect(readInviteSecret({})).toBeNull()
    expect(readInviteSecret({ INVITE_TOKEN_SECRET: '   ' })).toBeNull()
    expect(readInviteSecret({ INVITE_TOKEN_SECRET: 'x'.repeat(31) })).toBeNull()
  })
})

describe('invite tokens', () => {
  it('reads back the guest name and language it signed', async () => {
    const token = await signInviteToken({ guestName: 'Somchai Jaidee', locale: 'lo' }, secret)

    expect(await readInvite(token, secret)).toEqual({ guestName: 'Somchai Jaidee', locale: 'lo' })
  })

  it('round-trips a Thai name', async () => {
    const token = await signInviteToken({ guestName: 'คุณสมหญิง ใจดี', locale: 'th' }, secret)

    expect(await readInvite(token, secret)).toEqual({ guestName: 'คุณสมหญิง ใจดี', locale: 'th' })
  })

  it('reads a link made before links carried a language as having no language', async () => {
    expect(await readInvite(await signClaims({ name: 'Somchai' }), secret)).toEqual({ guestName: 'Somchai', locale: null })
  })

  it('keeps the name but drops a language the site no longer offers, or one that is not a language', async () => {
    for (const lang of ['jp', 'constructor', '', 42, null]) {
      expect(await readInvite(await signClaims({ name: 'Somchai', lang }), secret)).toEqual({ guestName: 'Somchai', locale: null })
    }
  })

  it('rejects a token whose payload was changed', async () => {
    const [header, , signature] = (await signGuest('Somchai')).split('.')
    const forgedName = [header, base64url({ name: 'Mallory', lang: 'en', iat: 1 }), signature].join('.')
    const forgedLanguage = [header, base64url({ name: 'Somchai', lang: 'lo', iat: 1 }), signature].join('.')

    expect(await readInvite(forgedName, secret)).toBeNull()
    expect(await readInvite(forgedLanguage, secret)).toBeNull()
  })

  it('rejects a token signed with another secret', async () => {
    expect(await readInvite(await signGuest('Somchai', otherSecret), secret)).toBeNull()
  })

  it('rejects an unsigned alg "none" token', async () => {
    const unsigned = `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({ name: 'Mallory', iat: 1 })}.`

    expect(await readInvite(unsigned, secret)).toBeNull()
  })

  it('rejects a token signed with another algorithm', async () => {
    expect(await readInvite(await signClaims({ name: 'Somchai', lang: 'en' }, 'HS512'), secret)).toBeNull()
  })

  it('rejects a name claim that is not a 1 to 100 character string, whatever the language', async () => {
    expect(await readName(await signClaims({ name: 42, lang: 'en' }))).toBeNull()
    expect(await readName(await signClaims({ lang: 'en' }))).toBeNull()
    expect(await readName(await signClaims({ name: '   ', lang: 'en' }))).toBeNull()
    expect(await readName(await signClaims({ name: 'x'.repeat(101), lang: 'en' }))).toBeNull()
    expect(await readName(await signClaims({ name: 'x'.repeat(100), lang: 'en' }))).toBe('x'.repeat(100))
  })

  it('returns null for a missing or malformed token', async () => {
    expect(await readInvite(undefined, secret)).toBeNull()
    expect(await readInvite('', secret)).toBeNull()
    expect(await readInvite('not-a-token', secret)).toBeNull()
  })

  it('returns null when the server has no secret', async () => {
    expect(await readInvite(await signGuest('Somchai'), null)).toBeNull()
  })
})
