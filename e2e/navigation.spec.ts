import { test, expect } from './fixtures'
import { NAV_ROUTES } from './routes'
import en from '../src/locale/en/translations.json'

const PRIMARY_TABS = [en.nav.home, en.nav.schedule, en.nav.map, en.nav.rsvp]
const MORE_ITEMS = [en.nav.seating, en.nav.gallery, en.nav.story, en.nav.photoBooth]

test.describe('navigation', () => {
  for (const { path } of NAV_ROUTES) {
    test(`${path} loads with the navbar and no errors`, async ({ page, errors, context }) => {
      await context.grantPermissions([])
      const response = await page.goto(path)
      expect(response?.status()).toBe(200)
      await expect(page.getByRole('banner')).toBeVisible()
      await expect(page.locator('main').first()).toBeVisible()
      expect(errors).toEqual([])
    })
  }

  test('unknown route returns 404', async ({ page, errors }) => {
    const response = await page.goto('/does-not-exist')
    expect(response?.status()).toBe(404)
    errors.length = 0
  })

  test('desktop nav highlights the active link', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop nav is hidden below lg')
    await page.goto('/agenda')
    const nav = page.getByRole('banner').getByRole('navigation', { name: 'Main' })
    await expect(nav.getByRole('link', { name: en.nav.schedule })).toHaveClass(/font-semibold/)
    await expect(nav.getByRole('link', { name: en.nav.schedule })).toHaveAttribute('aria-current', 'page')
    await expect(nav.getByRole('link', { name: en.nav.home })).not.toHaveClass(/font-semibold/)
  })

  test('desktop nav lists every page and no bottom tab bar', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop nav is hidden below lg')
    await page.goto('/overview')
    const nav = page.getByRole('navigation', { name: 'Main' })
    await expect(nav).toHaveCount(1)
    await expect(nav.getByRole('link')).toHaveText([...PRIMARY_TABS, ...MORE_ITEMS])
    await expect(page.getByRole('button', { name: en.nav.more })).toHaveCount(0)
  })

  test('brand link returns to the landing page', async ({ page }) => {
    await page.goto('/agenda')
    await page.getByRole('link', { name: /P\s*&\s*J/ }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('banner')).toHaveCount(0)
  })

  test('bottom tab bar shows the primary pages and navigates', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'tab bar only below lg')
    await page.goto('/overview')
    const tabBar = page.getByRole('navigation', { name: 'Main' })
    await expect(tabBar.getByRole('link')).toHaveText(PRIMARY_TABS)
    await expect(tabBar.getByRole('button', { name: en.nav.more })).toBeVisible()
    await expect(tabBar.getByRole('link', { name: en.nav.home })).toHaveAttribute('aria-current', 'page')

    await tabBar.getByRole('link', { name: en.nav.schedule }).click()
    await expect(page).toHaveURL(/\/agenda$/)
    await expect(tabBar.getByRole('link', { name: en.nav.schedule })).toHaveAttribute('aria-current', 'page')
    await expect(tabBar.getByRole('link', { name: en.nav.home })).not.toHaveAttribute('aria-current', 'page')
  })

  test('more sheet opens, closes and navigates', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'tab bar only below lg')
    await page.goto('/overview')
    const more = page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: en.nav.more })
    const sheet = page.getByRole('dialog', { name: en.nav.more })

    await more.click()
    await expect(sheet).toBeVisible()
    await expect(more).toHaveAttribute('aria-expanded', 'true')
    await expect(sheet.getByRole('link')).toHaveText(MORE_ITEMS)
    await page.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)
    await expect(more).toHaveAttribute('aria-expanded', 'false')

    await more.click()
    await page.mouse.click(200, 80)
    await expect(sheet).toHaveCount(0)

    await more.click()
    await sheet.getByRole('button', { name: en.nav.close }).click()
    await expect(sheet).toHaveCount(0)

    await more.click()
    await sheet.getByRole('link', { name: en.nav.seating }).click()
    await expect(page).toHaveURL(/\/seating$/)
    await expect(sheet).toHaveCount(0)
  })

  for (const path of ['/overview', '/agenda', '/register']) {
    test(`bottom tab bar never covers the end of ${path}`, async ({ page, isMobile }) => {
      test.skip(!isMobile, 'tab bar only below lg')
      await page.goto(path)
      // Home renders its phase content after mount, so scroll again until the layout has settled.
      await expect
        .poll(async () => {
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
          const tabBar = await page.getByRole('navigation', { name: 'Main' }).boundingBox()
          const content = await page.locator('main').first().boundingBox()

          return content!.y + content!.height - tabBar!.y
        })
        .toBeLessThanOrEqual(1)
    })
  }
})
