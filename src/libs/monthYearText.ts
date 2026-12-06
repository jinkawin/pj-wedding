import type { Locale } from '@/locale/locales'
import { INTL_LOCALES } from '@/libs/weddingDateText'
import { fallbackDateNames, formatMonthYearWithNames, formatYearWithNames } from '@/libs/dateNames'

const firstOfMonth = (year: number, month: number) => new Date(Date.UTC(year, month - 1, 1))

/** A month and year in the guest's language, e.g. "March 2017", or "มีนาคม 2560" in Thai (Buddhist-era year). */
export function formatMonthYear(year: number, month: number, locale: Locale, hasIntlData?: boolean): string {
  const names = fallbackDateNames(locale, INTL_LOCALES[locale], hasIntlData)
  if (names) return formatMonthYearWithNames(names, year, month)

  return new Intl.DateTimeFormat(INTL_LOCALES[locale], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    firstOfMonth(year, month),
  )
}

/** Just the year number in the guest's calendar, e.g. "2017", or "2560" in Thai, matching formatMonthYear. */
export function formatYear(year: number, locale: Locale, hasIntlData?: boolean): string {
  const names = fallbackDateNames(locale, INTL_LOCALES[locale], hasIntlData)
  if (names) return formatYearWithNames(names, year)

  const parts = new Intl.DateTimeFormat(INTL_LOCALES[locale], { year: 'numeric', timeZone: 'UTC' }).formatToParts(
    firstOfMonth(year, 1),
  )

  return parts.find((part) => part.type === 'year')?.value ?? String(year)
}
