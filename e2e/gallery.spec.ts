import { test, expect } from './fixtures'
import { hiddenReason, isHidden } from './pageFlags'
import en from '../src/locale/en/translations.json'
import th from '../src/locale/th/translations.json'
import { GALLERY_ITEMS, TIMELINE_YEARS } from '../src/data/galleryData'
import { GALLERY_DETAILS, localize } from '../src/data/galleryDetails'
import { formatMonthYear, formatYear } from '../src/libs/monthYearText'

const dateOf = (index: number, locale: 'en' | 'th' = 'en') =>
  formatMonthYear(GALLERY_ITEMS[index].year, GALLERY_ITEMS[index].month, locale)

const titleOf = (index: number, locale: 'en' | 'th' = 'en') => {
  const item = GALLERY_ITEMS[index]
  const details = GALLERY_DETAILS[item.id]

  return details ? localize(details.title, locale) : dateOf(index, locale)
}

const FIRST_DATE = dateOf(0)
const FIRST_TITLE = titleOf(0)
const LAST_TITLE = titleOf(GALLERY_ITEMS.length - 1)

test.skip(isHidden('/gallery'), hiddenReason('/gallery'))

test.describe('gallery', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/gallery')
  })

  test('renders a card for every photo, labelled with its title and date', async ({ page }) => {
    const labels = await page.getByRole('heading', { level: 3 }).allInnerTexts()
    expect(labels).toEqual(GALLERY_ITEMS.map((_, i) => titleOf(i)))
    await expect(page.getByText(FIRST_DATE, { exact: false }).first()).toBeVisible()
  })

  test('photos load from the site itself', async ({ page }) => {
    const first = page.getByRole('img', { name: en.gallery.photoAlt.replace('{{date}}', FIRST_DATE) }).first()
    await expect(first).toHaveAttribute('src', GALLERY_ITEMS[0].src)
    await expect.poll(() => first.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  })

  test('has no category filter tabs', async ({ page }) => {
    for (const label of ['All Moments', 'Pre-Wedding', 'The Proposal', 'Trips & Daily Life']) {
      await expect(page.getByRole('button', { name: label, exact: true })).toHaveCount(0)
    }
  })

  test('year filter shows only that year', async ({ page }) => {
    const year = TIMELINE_YEARS[0]
    await page.getByRole('button', { name: String(year), exact: true }).click()
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(GALLERY_ITEMS.filter((i) => i.year === year).length)
    await page.getByRole('button', { name: en.gallery.allYears }).click()
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(GALLERY_ITEMS.length)
  })

  test('opening a card shows the lightbox with its title and date', async ({ page }) => {
    await page.getByRole('heading', { level: 3, name: FIRST_TITLE }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(FIRST_TITLE)
    await expect(dialog).toContainText(FIRST_DATE)
    await expect(dialog).toContainText(`1 of ${GALLERY_ITEMS.length}`)
  })

  test('next and previous wrap around', async ({ page }) => {
    await page.getByRole('heading', { level: 3, name: FIRST_TITLE }).first().click()
    const dialog = page.getByRole('dialog')
    await page.getByRole('button', { name: en.gallery.prev }).click()
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(LAST_TITLE)
    await page.getByRole('button', { name: en.gallery.next }).click()
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(FIRST_TITLE)
  })

  test('keyboard arrows navigate and Escape closes', async ({ page }) => {
    await page.getByRole('heading', { level: 3, name: FIRST_TITLE }).first().click()
    const dialog = page.getByRole('dialog')
    await page.keyboard.press('ArrowRight')
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(titleOf(1))
    await page.keyboard.press('ArrowLeft')
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(FIRST_TITLE)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  })

  test('close button closes, restores page scroll, and restores trigger focus', async ({ page }) => {
    const trigger = page.getByRole('heading', { level: 3 }).first().getByRole('button')
    await trigger.focus()
    await trigger.click()
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')
    await expect(page.getByRole('button', { name: en.gallery.close })).toBeFocused()
    await page.getByRole('button', { name: en.gallery.close }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
    await expect(trigger).toBeFocused()
  })
})

test('Thai guests see Thai titles, months and Buddhist-era years', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pj_wedding_locale', 'th'))
  await page.goto('/gallery')
  const first = GALLERY_ITEMS[0]
  await expect(page.getByRole('heading', { level: 3 }).first()).toHaveText(titleOf(0, 'th'))
  await expect(page.getByText(formatMonthYear(first.year, first.month, 'th'), { exact: false }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: formatYear(first.year, 'th'), exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: th.gallery.allYears })).toBeVisible()
})
