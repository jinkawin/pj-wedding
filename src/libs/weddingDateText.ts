import type { Locale } from '@/locale/I18nContext'

type LocaleFormat = { intl: string; hour12: boolean; timeSuffix: string }

export const INTL_LOCALES: Record<Locale, string> = { en: 'en-GB', th: 'th-TH', cn: 'zh-CN', jp: 'ja-JP' }

const FORMATS: Record<Locale, LocaleFormat> = {
  en: { intl: INTL_LOCALES.en, hour12: true, timeSuffix: '' },
  th: { intl: INTL_LOCALES.th, hour12: false, timeSuffix: ' น.' },
  cn: { intl: INTL_LOCALES.cn, hour12: false, timeSuffix: '' },
  jp: { intl: INTL_LOCALES.jp, hour12: false, timeSuffix: '' },
}

const TIME_ZONE = 'Asia/Bangkok'

/** The wedding's date and start time in the guest's language, always in Bangkok time. Thai shows the Buddhist-era year. */
export function formatWeddingDateText(date: Date, locale: Locale): { dateText: string; timeText: string } {
  const { intl, hour12, timeSuffix } = FORMATS[locale]
  const dateText = new Intl.DateTimeFormat(intl, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: TIME_ZONE,
  }).format(date)
  const time = new Intl.DateTimeFormat(hour12 ? 'en-US' : intl, {
    hour: 'numeric',
    minute: '2-digit',
    hour12,
    timeZone: TIME_ZONE,
  }).format(date)

  return { dateText, timeText: `${time}${timeSuffix}` }
}
