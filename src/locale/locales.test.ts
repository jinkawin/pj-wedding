// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { isLocale, LOCALES } from '@/locale/locales'

describe('isLocale', () => {
  it.each(LOCALES)('accepts %s', (locale) => {
    expect(isLocale(locale)).toBe(true)
  })

  it.each([
    ['a language the site no longer offers', 'jp'],
    ['an inherited object key', 'constructor'],
    ['another inherited object key', 'toString'],
    ['empty text', ''],
    ['the wrong case', 'EN'],
    ['the html lang for Chinese, which is not a site code', 'zh'],
    ['a number', 42],
    ['null', null],
    ['undefined', undefined],
    ['an object', { en: true }],
  ])('rejects %s', (_, value) => {
    expect(isLocale(value)).toBe(false)
  })
})
