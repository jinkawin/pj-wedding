import { describe, it, expect } from 'vitest'
import { getCalendarEventTimes } from './calendarEvent'

describe('getCalendarEventTimes', () => {
  it('converts a Bangkok start time to UTC and adds four hours', () => {
    expect(getCalendarEventTimes(new Date('2027-07-10T16:00:00+07:00'))).toEqual({
      startUtc: '20270710T090000Z',
      endUtc: '20270710T130000Z',
      startIso: '2027-07-10T09:00:00Z',
      endIso: '2027-07-10T13:00:00Z',
    })
  })

  it('rolls the end over to the next day when the event runs past midnight UTC', () => {
    const times = getCalendarEventTimes(new Date('2027-07-11T05:30:00+07:00'))
    expect(times.startUtc).toBe('20270710T223000Z')
    expect(times.endUtc).toBe('20270711T023000Z')
  })
})
