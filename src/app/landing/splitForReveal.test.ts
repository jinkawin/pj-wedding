import { afterEach, describe, expect, it, vi } from 'vitest'
import { splitForReveal } from '@/app/landing/splitForReveal'

const pieces = (...args: Parameters<typeof splitForReveal>) => splitForReveal(...args).map((word) => word.pieces)

/** The line as the page shows it. */
const joined = (...args: Parameters<typeof splitForReveal>) =>
  splitForReveal(...args)
    .map((word) => word.pieces.join('') + (word.hasSpaceAfter ? ' ' : ''))
    .join('')

describe('splitForReveal', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('cuts Latin and Chinese text into letters, kept together word by word', () => {
    expect(pieces('We’re in', 'en')).toEqual([['W', 'e', '’', 'r', 'e'], ['i', 'n']])
    expect(pieces('诚挚', 'cn')).toEqual([['诚', '挚']])
  })

  it('keeps Thai, Lao and Devanagari words whole, so no mark loses its letter', () => {
    expect(pieces('พิธีมงคลสมรส', 'th').every((word) => word.length === 1)).toBe(true)
    expect(pieces('हमारा शुभ विवाह', 'hi')).toEqual([['हमारा'], ['शुभ'], ['विवाह']])
    expect(pieces('ງານແຕ່ງດອງ', 'lo').every((word) => word.length === 1)).toBe(true)
  })

  it('finds the words in Thai, which has no spaces between them', () => {
    expect(pieces('ขอเรียนเชิญ', 'th').length).toBeGreaterThan(1)
  })

  it('never cuts where the text has a word joiner', () => {
    expect(pieces('จิณณ์\u2060กวิน', 'th')).toContainEqual([expect.stringContaining('\u2060กวิน')])
  })

  it('goes by the text, not the language: a Thai name on an English invite stays whole', () => {
    expect(pieces('Dear สมชาย', 'en')[0]).toEqual(['Dear'])
  })

  it.each([
    ['Saturday, 10 July 2027', 'en'],
    ['วันเสาร์ที่ 10 กรกฎาคม พ.ศ. 2570', 'th'],
    ['16:00 น.', 'th'],
    ['ຮ່ວມເປັນກຽດໃນງານມົງຄຸນແຕ່ງດອງ', 'lo'],
    ['2027年7月10日星期六', 'cn'],
  ] as const)('loses nothing of %s', (text, locale) => {
    expect(joined(text, locale)).toBe(text)
  })

  it('shows a whole phrase at once in a browser that cannot find words', () => {
    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined })

    expect(pieces('พิธีมงคลสมรส', 'th')).toEqual([['พิธีมงคลสมรส']])
  })
})
