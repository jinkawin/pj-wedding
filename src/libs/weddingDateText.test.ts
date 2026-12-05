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

  it('writes Chinese and Japanese dates in their own script', () => {
    expect(formatWeddingDateText(WEDDING, 'cn')).toEqual({ dateText: '2027年2月27日星期六', timeText: '10:00' })
    expect(formatWeddingDateText(WEDDING, 'jp')).toEqual({ dateText: '2027年2月27日土曜日', timeText: '10:00' })
  })

  it('uses Bangkok time whatever the device time zone', () => {
    const lateEvening = new Date('2027-02-27T23:30:00+07:00')
    expect(formatWeddingDateText(lateEvening, 'en')).toEqual({ dateText: 'Saturday, 27 February 2027', timeText: '11:30 PM' })
  })
})
