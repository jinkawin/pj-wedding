import type { Locale } from '@/locale/I18nContext'

type LocaleFormat = { intl: string; hour12: boolean; timeSuffix: string }

const FORMATS: Record<Locale, LocaleFormat> = {
  en: { intl: 'en-GB', hour12: true, timeSuffix: '' },
  th: { intl: 'th-TH', hour12: false, timeSuffix: ' น.' },
  cn: { intl: 'zh-CN', hour12: false, timeSuffix: '' },
  jp: { intl: 'ja-JP', hour12: false, timeSuffix: '' },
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
