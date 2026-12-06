// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { isAdminPassword, parseInviteRequest, readAdminPassword } from '@/app/admin/usecase'

describe('parseInviteRequest', () => {
  it('accepts a password and a trimmed guest name', () => {
    expect(parseInviteRequest({ password: 'open sesame', guestName: '  Somchai Jaidee  ' })).toEqual({
      password: 'open sesame',
      guestName: 'Somchai Jaidee',
    })
  })

  it('rejects a missing, blank or too long guest name', () => {
    expect(parseInviteRequest({ password: 'pw' })).toBeNull()
    expect(parseInviteRequest({ password: 'pw', guestName: '   ' })).toBeNull()
    expect(parseInviteRequest({ password: 'pw', guestName: 'x'.repeat(101) })).toBeNull()
  })

  it('rejects a missing or empty password', () => {
    expect(parseInviteRequest({ guestName: 'Somchai' })).toBeNull()
    expect(parseInviteRequest({ password: '', guestName: 'Somchai' })).toBeNull()
    expect(parseInviteRequest({ password: 42, guestName: 'Somchai' })).toBeNull()
  })

  it('rejects anything that is not an object', () => {
    expect(parseInviteRequest(null)).toBeNull()
    expect(parseInviteRequest('Somchai')).toBeNull()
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
