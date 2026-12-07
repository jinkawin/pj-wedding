import { describe, it, expect } from 'vitest'
import { formatMonthYear, formatYear } from './monthYearText'

describe('formatMonthYear', () => {
  it('writes the month and year in English', () => {
    expect(formatMonthYear(2017, 3, 'en')).toBe('March 2017')
  })

  it('uses Thai month names and the Buddhist-era year', () => {
    expect(formatMonthYear(2017, 3, 'th')).toBe('มีนาคม 2560')
  })

  it('writes the month and year in Hindi, Nepali, Indonesian and Lao with the Gregorian year', () => {
    expect(formatMonthYear(2017, 3, 'hi')).toBe('मार्च 2017')
    expect(formatMonthYear(2017, 3, 'ne')).toBe('२०१७ मार्च')
    expect(formatMonthYear(2017, 3, 'id')).toBe('Maret 2017')
    expect(formatMonthYear(2017, 3, 'lo')).toBe('ມີນາ 2017')
  })

  it('handles the first and last month of the year', () => {
    expect(formatMonthYear(2021, 1, 'en')).toBe('January 2021')
    expect(formatMonthYear(2026, 12, 'en')).toBe('December 2026')
  })
})

describe('formatYear', () => {
  it('gives the plain year number in each calendar', () => {
    expect(formatYear(2017, 'en')).toBe('2017')
    expect(formatYear(2017, 'th')).toBe('2560')
    expect(formatYear(2017, 'cn')).toBe('2017')
    expect(formatYear(2017, 'hi')).toBe('2017')
    expect(formatYear(2017, 'ne')).toBe('२०१७')
    expect(formatYear(2017, 'id')).toBe('2017')
    expect(formatYear(2017, 'lo')).toBe('2017')
  })
})

describe('Nepali and Lao without Intl date data (as in Chrome)', () => {
  it.each(['ne', 'lo'] as const)('%s reads exactly as with full Intl data for every month', (locale) => {
    for (let month = 1; month <= 12; month++) {
      expect(formatMonthYear(2019, month, locale, false)).toBe(formatMonthYear(2019, month, locale, true))
    }
    expect(formatYear(2019, locale, false)).toBe(formatYear(2019, locale, true))
  })
})
