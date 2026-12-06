import { describe, it, expect } from 'vitest'
import { formatWeddingDateText } from './weddingDateText'

const WEDDING = new Date('2027-02-27T10:00:00+07:00')

describe('formatWeddingDateText', () => {
  it('writes English with a 12-hour clock', () => {
    expect(formatWeddingDateText(WEDDING, 'en')).toEqual({ dateText: 'Saturday, 27 February 2027', timeText: '10:00 AM' })
  })

  it('writes Thai with the Buddhist-era year and น.', () => {
    expect(formatWeddingDateText(WEDDING, 'th')).toEqual({ dateText: 'วันเสาร์ที่ 27 กุมภาพันธ์ 2570', timeText: '10:00 น.' })
  })

  it('writes Chinese dates in Chinese script', () => {
    expect(formatWeddingDateText(WEDDING, 'cn')).toEqual({ dateText: '2027年2月27日星期六', timeText: '10:00' })
  })

  it('writes Hindi in Devanagari with Western digits and the part of the day before a 12-hour time', () => {
    expect(formatWeddingDateText(WEDDING, 'hi')).toEqual({ dateText: 'शनिवार, 27 फ़रवरी 2027', timeText: 'सुबह 10:00 बजे' })
    expect(formatWeddingDateText(new Date('2027-07-10T16:00:00+07:00'), 'hi').timeText).toBe('शाम 4:00 बजे')
  })

  it('writes Nepali in Devanagari with Nepali digits and बजे', () => {
    expect(formatWeddingDateText(WEDDING, 'ne')).toEqual({ dateText: '२०२७ फेब्रुअरी २७, शनिबार', timeText: '१०:०० बजे' })
  })

  it('writes Indonesian with a 24-hour clock and a dot between hours and minutes', () => {
    expect(formatWeddingDateText(WEDDING, 'id')).toEqual({ dateText: 'Sabtu, 27 Februari 2027', timeText: '10.00' })
  })

  it('writes Lao in Lao script with a Gregorian year and ໂມງ', () => {
    expect(formatWeddingDateText(WEDDING, 'lo')).toEqual({ dateText: 'ວັນເສົາ, 27 ກຸມພາ 2027', timeText: '10:00 ໂມງ' })
  })

  it('uses Bangkok time whatever the device time zone', () => {
    const lateEvening = new Date('2027-02-27T23:30:00+07:00')
    expect(formatWeddingDateText(lateEvening, 'en')).toEqual({ dateText: 'Saturday, 27 February 2027', timeText: '11:30 PM' })
  })
})

describe('Nepali and Lao without Intl date data (as in Chrome)', () => {
  const WEDDING_DAY = new Date('2027-07-10T16:00:00+07:00')
  const MIDNIGHT_EDGE = new Date('2027-12-31T17:30:00Z') // 00:30 on 1 January 2028 in Bangkok

  it.each(['ne', 'lo'] as const)('%s reads exactly as with full Intl data', (locale) => {
    for (const date of [WEDDING_DAY, MIDNIGHT_EDGE]) {
      expect(formatWeddingDateText(date, locale, false)).toEqual(formatWeddingDateText(date, locale, true))
    }
  })

  it('gives the wedding day in Nepali and Lao', () => {
    expect(formatWeddingDateText(WEDDING_DAY, 'ne', false)).toEqual({ dateText: '२०२७ जुलाई १०, शनिबार', timeText: '१६:०० बजे' })
    expect(formatWeddingDateText(WEDDING_DAY, 'lo', false)).toEqual({ dateText: 'ວັນເສົາ, 10 ກໍລະກົດ 2027', timeText: '16:00 ໂມງ' })
  })
})
