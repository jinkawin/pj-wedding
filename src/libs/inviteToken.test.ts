// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { SignJWT } from 'jose'
import { readGuestName, readInviteSecret, signInviteToken } from '@/libs/inviteToken'

const SECRET_TEXT = 'a-test-secret-that-is-at-least-32-characters-long'
const secret = readInviteSecret({ INVITE_TOKEN_SECRET: SECRET_TEXT })!
const otherSecret = readInviteSecret({ INVITE_TOKEN_SECRET: 'a-different-secret-that-is-also-32-characters' })!

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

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
  it('reads back the guest name it signed', async () => {
    const token = await signInviteToken('Somchai Jaidee', secret)

    expect(await readGuestName(token, secret)).toBe('Somchai Jaidee')
  })

  it('round-trips a Thai name', async () => {
    const token = await signInviteToken('คุณสมหญิง ใจดี', secret)

    expect(await readGuestName(token, secret)).toBe('คุณสมหญิง ใจดี')
  })

  it('rejects a token whose payload was changed', async () => {
    const [header, , signature] = (await signInviteToken('Somchai', secret)).split('.')
    const forged = [header, base64url({ name: 'Mallory', iat: 1 }), signature].join('.')

    expect(await readGuestName(forged, secret)).toBeNull()
  })

  it('rejects a token signed with another secret', async () => {
    const token = await signInviteToken('Somchai', otherSecret)

    expect(await readGuestName(token, secret)).toBeNull()
  })

  it('rejects an unsigned alg "none" token', async () => {
    const unsigned = `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({ name: 'Mallory', iat: 1 })}.`

    expect(await readGuestName(unsigned, secret)).toBeNull()
  })

  it('rejects a token signed with another algorithm', async () => {
    expect(await readGuestName(await signClaims({ name: 'Somchai' }, 'HS512'), secret)).toBeNull()
  })

  it('rejects a name claim that is not a 1 to 100 character string', async () => {
    expect(await readGuestName(await signClaims({ name: 42 }), secret)).toBeNull()
    expect(await readGuestName(await signClaims({}), secret)).toBeNull()
    expect(await readGuestName(await signClaims({ name: '   ' }), secret)).toBeNull()
    expect(await readGuestName(await signClaims({ name: 'x'.repeat(101) }), secret)).toBeNull()
    expect(await readGuestName(await signClaims({ name: 'x'.repeat(100) }), secret)).toBe('x'.repeat(100))
  })

  it('returns null for a missing or malformed token', async () => {
    expect(await readGuestName(undefined, secret)).toBeNull()
    expect(await readGuestName('', secret)).toBeNull()
    expect(await readGuestName('not-a-token', secret)).toBeNull()
  })

  it('returns null when the server has no secret', async () => {
    const token = await signInviteToken('Somchai', secret)

    expect(await readGuestName(token, null)).toBeNull()
  })
})
