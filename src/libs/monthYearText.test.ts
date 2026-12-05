import { describe, it, expect } from 'vitest'
import { formatMonthYear, formatYear } from './monthYearText'

describe('formatMonthYear', () => {
  it('writes the month and year in English', () => {
    expect(formatMonthYear(2017, 3, 'en')).toBe('March 2017')
  })

  it('uses Thai month names and the Buddhist-era year', () => {
    expect(formatMonthYear(2017, 3, 'th')).toBe('มีนาคม 2560')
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
    expect(formatYear(2017, 'jp')).toBe('2017')
  })
})
