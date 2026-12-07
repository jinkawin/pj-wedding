import { test, expect } from './fixtures'
import { LOCALES, NAV_ROUTES } from './routes'
import { isHidden } from './pageFlags'
import en from '../src/locale/en/translations.json'
import th from '../src/locale/th/translations.json'
import cn from '../src/locale/cn/translations.json'
import hi from '../src/locale/hi/translations.json'
import ne from '../src/locale/ne/translations.json'
import id from '../src/locale/id/translations.json'
import lo from '../src/locale/lo/translations.json'
import { weddingConfig } from '../src/configs/app'
import { formatWeddingDateText } from '../src/libs/weddingDateText'

const STORAGE_KEY = 'pj_wedding_locale'
const dictionaries = { en, th, cn, hi, ne, id, lo }

type Dict = { nav: Record<string, string> }
const navLabel = (code: keyof typeof dictionaries, key: string) =>
  (dictionaries[code] as unknown as Dict).nav[key]

const flatten = (obj: unknown, prefix = ''): string[] =>
  Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  )

test.describe('i18n', () => {
  test('defaults to English', async ({ page }) => {
    await page.goto('/overview')
    await expect(page.getByRole('banner').getByRole('button', { name: /EN/ })).toBeVisible()
  })

  for (const { code, label } of LOCALES) {
    test(`switching to ${code} updates the nav and persists across reload`, async ({ page }) => {
      await page.goto('/overview')
      await page.getByRole('banner').getByRole('button', { name: /EN/ }).click()
      await page.getByRole('button', { name: label, exact: false }).click()
      await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY)).toBe(code)

      const expected = navLabel(code, 'map')
      const mainNav = page.getByRole('navigation', { name: 'Main' })
      await expect(mainNav.getByRole('link', { name: expected, exact: true })).toBeVisible()

      await page.reload()
      await expect(mainNav.getByRole('link', { name: expected, exact: true })).toBeVisible()
    })
  }

  test('locale choice survives route changes', async ({ page }) => {
    await page.addInitScript(([k]) => localStorage.setItem(k, 'th'), [STORAGE_KEY])
    await page.goto('/location')
    await expect(page.getByRole('banner').getByRole('button', { name: /TH/ })).toBeVisible()
    await page.goto('/register')
    await expect(page.getByRole('banner').getByRole('button', { name: /TH/ })).toBeVisible()
  })

  test('a guest who saved Japanese, which the site no longer offers, gets English', async ({ page }) => {
    await page.addInitScript(([k]) => localStorage.setItem(k, 'jp'), [STORAGE_KEY])
    await page.goto('/overview')
    await expect(page.getByRole('banner').getByRole('button', { name: /EN/ })).toBeVisible()
  })

  test('html lang attribute follows the selected locale', async ({ page }) => {
    await page.addInitScript(([k]) => localStorage.setItem(k, 'th'), [STORAGE_KEY])
    await page.goto('/overview')
    await expect(page.getByRole('banner').getByRole('button', { name: /TH/ })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  })

  test('switching to Lao from the menu updates the nav and html lang', async ({ page }) => {
    await page.goto('/overview')
    await page.getByRole('banner').getByRole('button', { name: /EN/ }).click()
    await page.getByRole('button', { name: 'ລາວ' }).click()
    await expect(page.getByRole('banner').getByRole('button', { name: /LO/ })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'lo')
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: lo.nav.home })).toBeVisible()
    await expect(page.getByText(lo.overview.noAlcohol)).toBeVisible()
  })

  test('a Hindi guest sees the date in Hindi', async ({ page }) => {
    const { dateText, timeText } = formatWeddingDateText(new Date(weddingConfig.weddingDate), 'hi')
    expect(dateText).toMatch(/^[\u0900-\u097F]+, \d{1,2} [\u0900-\u097F]+ 20\d\d$/)
    expect(timeText).toMatch(/ बजे$/)
    await page.addInitScript(([k]) => localStorage.setItem(k, 'hi'), [STORAGE_KEY])
    await page.goto('/overview')
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
    await expect(page.getByText(dateText, { exact: true })).toBeVisible()
    await expect(page.getByText(timeText, { exact: true })).toBeVisible()
  })

  test('a Thai guest sees the date in Thai with the Buddhist-era year', async ({ page }) => {
    const { dateText, timeText } = formatWeddingDateText(new Date(weddingConfig.weddingDate), 'th')
    expect(dateText).toMatch(/25\d\d$/)
    expect(timeText).toMatch(/ น\.$/)
    await page.addInitScript(([k]) => localStorage.setItem(k, 'th'), [STORAGE_KEY])
    await page.goto('/overview')
    await expect(page.getByText(dateText, { exact: true })).toBeVisible()
    await expect(page.getByText(timeText, { exact: true })).toBeVisible()
  })

  test('every locale has every English key', () => {
    const enKeys = flatten(en)
    for (const [code, dict] of Object.entries({ th, cn, hi, ne, id, lo })) {
      const keys = new Set(flatten(dict))
      const missing = enKeys.filter((k) => !keys.has(k))
      expect(missing, `${code} missing keys`).toEqual([])
    }
  })

  test.describe('no raw translation keys leak into the UI', () => {
    const enKeys = flatten(en).filter((k) => k.includes('.'))
    for (const { code } of LOCALES) {
      for (const { path } of NAV_ROUTES.filter((route) => !isHidden(route.path))) {
        test(`${code} ${path}`, async ({ page }) => {
          await page.addInitScript(([k, c]) => localStorage.setItem(k, c), [STORAGE_KEY, code])
          await page.goto(path)
          await page.waitForLoadState('networkidle')
          const text = await page.locator('body').innerText()
          const leaked = enKeys.filter((k) => text.includes(k))
          expect(leaked).toEqual([])
        })
      }
    }
  })
})
