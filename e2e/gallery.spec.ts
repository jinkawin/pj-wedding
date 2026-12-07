import { test, expect } from './fixtures'
import { hiddenReason, isHidden } from './pageFlags'
import en from '../src/locale/en/translations.json'
import th from '../src/locale/th/translations.json'
import { GALLERY_ITEMS, TIMELINE_YEARS } from '../src/data/galleryData'
import { formatMonthYear, formatYear } from '../src/libs/monthYearText'

const dateOf = (index: number) => formatMonthYear(GALLERY_ITEMS[index].year, GALLERY_ITEMS[index].month, 'en')
const FIRST = dateOf(0)
const LAST = dateOf(GALLERY_ITEMS.length - 1)

test.skip(isHidden('/gallery'), hiddenReason('/gallery'))

test.describe('gallery', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/gallery')
  })

  test('renders a card for every photo, labelled with its month and year', async ({ page }) => {
    const labels = await page.getByRole('heading', { level: 3 }).allInnerTexts()
    expect(labels).toEqual(GALLERY_ITEMS.map((_, i) => dateOf(i)))
  })

  test('photos load from the site itself', async ({ page }) => {
    const first = page.getByRole('img', { name: en.gallery.photoAlt.replace('{{date}}', FIRST) }).first()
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

  test('opening a card shows the lightbox with its date', async ({ page }) => {
    await page.getByRole('heading', { level: 3, name: FIRST }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(FIRST)
    await expect(dialog).toContainText(`1 of ${GALLERY_ITEMS.length}`)
  })

  test('next and previous wrap around', async ({ page }) => {
    await page.getByRole('heading', { level: 3, name: FIRST }).first().click()
    const dialog = page.getByRole('dialog')
    await page.getByRole('button', { name: en.gallery.prev }).click()
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(LAST)
    await page.getByRole('button', { name: en.gallery.next }).click()
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(FIRST)
  })

  test('keyboard arrows navigate and Escape closes', async ({ page }) => {
    await page.getByRole('heading', { level: 3, name: FIRST }).first().click()
    const dialog = page.getByRole('dialog')
    await page.keyboard.press('ArrowRight')
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(dateOf(1))
    await page.keyboard.press('ArrowLeft')
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(FIRST)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  })

  test('close button closes and restores page scroll', async ({ page }) => {
    await page.getByRole('heading', { level: 3, name: FIRST }).first().click()
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')
    await page.getByRole('button', { name: en.gallery.close }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
  })
})

test('Thai guests see Thai months and Buddhist-era years', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pj_wedding_locale', 'th'))
  await page.goto('/gallery')
  const first = GALLERY_ITEMS[0]
  await expect(page.getByRole('heading', { level: 3 }).first()).toHaveText(formatMonthYear(first.year, first.month, 'th'))
  await expect(page.getByRole('button', { name: formatYear(first.year, 'th'), exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: th.gallery.allYears })).toBeVisible()
})
