import { describe, expect, it } from 'vitest'
import { readNickname } from './nickname'

describe('readNickname', () => {
  it('tidies spacing inside and around the name', () => {
    expect(readNickname('  Khun   Somchai \n')).toBe('Khun Somchai')
  })

  it('keeps Thai and other scripts', () => {
    expect(readNickname('พลอย')).toBe('พลอย')
  })

  it('drops control characters', () => {
    expect(readNickname('Pl\u0000oy\u0007')).toBe('Ploy')
  })

  it.each([
    ['nothing', null],
    ['a file', new File(['x'], 'x.txt')],
    ['blank text', '  \t '],
    ['a name over 30 characters', 'x'.repeat(31)],
  ])('refuses %s', (_label, value) => {
    expect(readNickname(value)).toBeNull()
  })

  it('accepts a name of exactly 30 characters', () => {
    expect(readNickname('x'.repeat(30))).toHaveLength(30)
  })
})
