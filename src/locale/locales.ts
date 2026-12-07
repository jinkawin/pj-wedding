// No 'use client' here: server code reads these values too, and a client module would hand it references instead.

/** Every language the site offers, in the order the language menus list them. */
export const LOCALES = ['en', 'th', 'cn', 'hi', 'ne', 'id', 'lo'] as const

export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value)

/** Each language's name in that language, as the language menus show it. */
export const NATIVE_LANGUAGE_NAMES: Record<Locale, string> = {
  en: 'English',
  th: 'ไทย',
  cn: '中文',
  hi: 'हिन्दी',
  ne: 'नेपाली',
  id: 'Bahasa Indonesia',
  lo: 'ລາວ',
}

/** Each language's name in English, as the Google Sheet and the admin page show it. */
export const ENGLISH_LANGUAGE_NAMES: Record<Locale, string> = {
  en: 'English',
  th: 'Thai',
  cn: 'Chinese',
  hi: 'Hindi',
  ne: 'Nepali',
  id: 'Indonesian',
  lo: 'Lao',
}
