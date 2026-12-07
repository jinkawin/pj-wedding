import type { Locale } from '@/locale/locales'

/**
 * Chrome ships without Nepali and Lao date data, so Intl falls back to English there.
 * These tables (taken from Node's full ICU data) rebuild the same text Intl gives where the data exists.
 */
type DateNames = {
  weekdays: readonly string[]
  months: readonly string[]
  digits?: string
  fullDate: (parts: { weekday: string; day: string; month: string; year: string }) => string
  monthYear: (parts: { month: string; year: string }) => string
}

const DATE_NAMES: Partial<Record<Locale, DateNames>> = {
  ne: {
    weekdays: ['आइतबार', 'सोमबार', 'मङ्गलबार', 'बुधबार', 'बिहिबार', 'शुक्रबार', 'शनिबार'],
    months: ['जनवरी', 'फेब्रुअरी', 'मार्च', 'अप्रिल', 'मे', 'जुन', 'जुलाई', 'अगस्ट', 'सेप्टेम्बर', 'अक्टोबर', 'नोभेम्बर', 'डिसेम्बर'],
    digits: '०१२३४५६७८९',
    fullDate: ({ weekday, day, month, year }) => `${year} ${month} ${day}, ${weekday}`,
    monthYear: ({ month, year }) => `${year} ${month}`,
  },
  lo: {
    weekdays: ['ວັນອາທິດ', 'ວັນຈັນ', 'ວັນອັງຄານ', 'ວັນພຸດ', 'ວັນພະຫັດ', 'ວັນສຸກ', 'ວັນເສົາ'],
    months: ['ມັງກອນ', 'ກຸມພາ', 'ມີນາ', 'ເມສາ', 'ພຶດສະພາ', 'ມິຖຸນາ', 'ກໍລະກົດ', 'ສິງຫາ', 'ກັນຍາ', 'ຕຸລາ', 'ພະຈິກ', 'ທັນວາ'],
    fullDate: ({ weekday, day, month, year }) => `${weekday}, ${day} ${month} ${year}`,
    monthYear: ({ month, year }) => `${month} ${year}`,
  },
}

const toDigits = (text: string, digits?: string) => (digits ? text.replace(/\d/g, (d) => digits[Number(d)]) : text)

/** The calendar fields of a date in a time zone, read with en-US, which every browser has. */
function calendarFields(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(date)
  const field = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(field('weekday'))

  return { weekday, day: field('day'), month: Number(field('month')), year: field('year'), hour: field('hour'), minute: field('minute') }
}

/** The name tables to use for this locale, or null when the browser's Intl already has the data (or none is needed). */
export function fallbackDateNames(locale: Locale, intlLocale: string, hasIntlData = Intl.DateTimeFormat.supportedLocalesOf(intlLocale).length > 0) {
  const names = DATE_NAMES[locale]

  return names && !hasIntlData ? names : null
}

export function formatFullDate(names: DateNames, date: Date, timeZone: string): string {
  const { weekday, day, month, year } = calendarFields(date, timeZone)

  return names.fullDate({
    weekday: names.weekdays[weekday],
    day: toDigits(day, names.digits),
    month: names.months[month - 1],
    year: toDigits(year, names.digits),
  })
}

/** A 24-hour time such as "16:00", or "0:30" just after midnight, as Intl writes it for these languages. */
export function formatTime24(names: DateNames, date: Date, timeZone: string): string {
  const { hour, minute } = calendarFields(date, timeZone)

  return toDigits(`${Number(hour)}:${minute}`, names.digits)
}

export function formatMonthYearWithNames(names: DateNames, year: number, month: number): string {
  return names.monthYear({ month: names.months[month - 1], year: toDigits(String(year), names.digits) })
}

export function formatYearWithNames(names: DateNames, year: number): string {
  return toDigits(String(year), names.digits)
}
