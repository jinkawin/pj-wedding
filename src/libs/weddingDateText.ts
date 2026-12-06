import type { Locale } from '@/locale/locales'
import { fallbackDateNames, formatFullDate, formatTime24 } from '@/libs/dateNames'

/** `clock` picks 12- or 24-hour time; `timeIntl` formats the time in another locale when set. */
type LocaleFormat = { intl: string; timeIntl?: string; clock: Intl.DateTimeFormatOptions; timeSuffix: string }

const TWENTY_FOUR_HOUR: Intl.DateTimeFormatOptions = { hour12: false }

export const INTL_LOCALES: Record<Locale, string> = {
  en: 'en-GB',
  th: 'th-TH',
  cn: 'zh-CN',
  hi: 'hi-IN',
  ne: 'ne-NP',
  id: 'id-ID',
  lo: 'lo-LA',
}

const FORMATS: Record<Locale, LocaleFormat> = {
  en: { intl: INTL_LOCALES.en, timeIntl: 'en-US', clock: { hour12: true }, timeSuffix: '' },
  th: { intl: INTL_LOCALES.th, clock: TWENTY_FOUR_HOUR, timeSuffix: ' น.' },
  cn: { intl: INTL_LOCALES.cn, clock: TWENTY_FOUR_HOUR, timeSuffix: '' },
  // Hindi speakers say the part of the day with a 12-hour time: "शाम 4:00 बजे" (4:00 in the evening).
  hi: { intl: INTL_LOCALES.hi, clock: { hour12: true, dayPeriod: 'short' }, timeSuffix: ' बजे' },
  ne: { intl: INTL_LOCALES.ne, clock: TWENTY_FOUR_HOUR, timeSuffix: ' बजे' },
  id: { intl: INTL_LOCALES.id, clock: TWENTY_FOUR_HOUR, timeSuffix: '' },
  lo: { intl: INTL_LOCALES.lo, clock: TWENTY_FOUR_HOUR, timeSuffix: ' ໂມງ' },
}

const TIME_ZONE = 'Asia/Bangkok'

/** The wedding's date and start time in the guest's language, always in Bangkok time. Thai shows the Buddhist-era year. */
export function formatWeddingDateText(
  date: Date,
  locale: Locale,
  hasIntlData?: boolean,
): { dateText: string; timeText: string } {
  const { intl, timeIntl = intl, clock, timeSuffix } = FORMATS[locale]
  const names = fallbackDateNames(locale, intl, hasIntlData)
  if (names) {
    return { dateText: formatFullDate(names, date, TIME_ZONE), timeText: `${formatTime24(names, date, TIME_ZONE)}${timeSuffix}` }
  }
  const dateText = new Intl.DateTimeFormat(intl, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: TIME_ZONE,
  }).format(date)
  const time = new Intl.DateTimeFormat(timeIntl, {
    hour: 'numeric',
    minute: '2-digit',
    ...clock,
    timeZone: TIME_ZONE,
  }).format(date)

  return { dateText, timeText: `${time}${timeSuffix}` }
}
