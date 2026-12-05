const EVENT_DURATION_MS = 4 * 60 * 60 * 1000

export type CalendarEventTimes = {
  /** Compact UTC form used by Google Calendar and .ics files, e.g. 20270710T090000Z. */
  startUtc: string
  endUtc: string
  /** ISO 8601 UTC form used by Outlook, e.g. 2027-07-10T09:00:00Z. */
  startIso: string
  endIso: string
}

const isoUtc = (date: Date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z')
const compactUtc = (date: Date) => isoUtc(date).replace(/[-:]/g, '')

/** Start and end of the wedding calendar event, which lasts four hours from `start`. */
export function getCalendarEventTimes(start: Date): CalendarEventTimes {
  const end = new Date(start.getTime() + EVENT_DURATION_MS)

  return { startUtc: compactUtc(start), endUtc: compactUtc(end), startIso: isoUtc(start), endIso: isoUtc(end) }
}
