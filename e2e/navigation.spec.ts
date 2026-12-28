import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import { NAV_ROUTES } from './routes'
import { VISIBLE, isHidden, navLabel } from './pageFlags'
import en from '../src/locale/en/translations.json'

const PRIMARY_TABS = VISIBLE.primary.map((item) => navLabel(item.key))

/** A page load that lands on the overview holds its menus until a scroll, as if the guest had opened the envelope. */
const scrollForMenus = async (page: Page) => {
  await page.mouse.wheel(0, 200)
  await expect(page.locator('nav[aria-label="Main"].fixed')).not.toHaveAttribute('data-held')
}
const MORE_ITEMS = VISIBLE.more.map((item) => navLabel(item.key))

test.describe('navigation', () => {
  for (const { path } of NAV_ROUTES.filter((route) => !isHidden(route.path))) {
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
    await page.goto('/register')
    const nav = page.getByRole('banner').getByRole('navigation', { name: 'Main' })
    await expect(nav.getByRole('link', { name: en.nav.rsvp, exact: true })).toHaveClass(/font-semibold/)
    await expect(nav.getByRole('link', { name: en.nav.rsvp, exact: true })).toHaveAttribute('aria-current', 'page')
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

  test('brand link returns to the overview page', async ({ page }) => {
    await page.goto('/location')
    await page.getByRole('link', { name: /P\s*&\s*J/ }).click()
    await expect(page).toHaveURL(/\/overview$/)
    await expect(page.getByRole('banner')).toBeVisible()
  })

  test('bottom tab bar shows the primary pages and navigates', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'tab bar only below lg')
    await page.goto('/overview')
    await scrollForMenus(page)
    const tabBar = page.getByRole('navigation', { name: 'Main' })
    await expect(tabBar.getByRole('link')).toHaveText(PRIMARY_TABS)
    await expect(tabBar.getByRole('button', { name: en.nav.more })).toHaveCount(MORE_ITEMS.length > 0 ? 1 : 0)
    await expect(tabBar.getByRole('link', { name: en.nav.home })).toHaveAttribute('aria-current', 'page')

    await tabBar.getByRole('link', { name: en.nav.rsvp }).click()
    await expect(page).toHaveURL(/\/register$/)
    await expect(tabBar.getByRole('link', { name: en.nav.rsvp })).toHaveAttribute('aria-current', 'page')
    await expect(tabBar.getByRole('link', { name: en.nav.home })).not.toHaveAttribute('aria-current', 'page')
  })

  test('more sheet opens, closes and navigates', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'tab bar only below lg')
    test.skip(VISIBLE.more.length === 0, 'every More page is turned off')
    const [firstMore] = VISIBLE.more
    await page.goto('/overview')
    await scrollForMenus(page)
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
    await sheet.getByRole('link', { name: navLabel(firstMore.key) }).click()
    await expect(page).toHaveURL(new RegExp(`${firstMore.href}$`))
    await expect(sheet).toHaveCount(0)
  })

  test('a phone that lands on the overview hides the brand and bottom menu, keeping mute and language visible, until scroll', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'Desktops keep their top bar.')
    const bottomMenu = page.locator('nav[aria-label="Main"].fixed')
    await page.goto('/overview')

    await expect(page.getByRole('banner')).toHaveAttribute('data-held', '')
    await expect(page.getByRole('banner').getByRole('link', { name: 'P & J' })).not.toBeInViewport()
    await expect(page.getByRole('banner').getByRole('button', { name: en.music.mute })).toBeInViewport()
    await expect(page.getByRole('banner').getByRole('button', { name: /EN/ })).toBeInViewport()
    await expect(bottomMenu).not.toBeInViewport()
    await expect(page.getByTestId('confetti')).toHaveCount(1)
    // Nothing sits above the card: the page starts at the very top.
    expect((await page.locator('main').first().boundingBox())!.y).toBe(0)

    await page.mouse.wheel(0, 200)
    await expect(page.getByRole('banner').getByRole('link', { name: 'P & J' })).toBeInViewport()
    await expect(bottomMenu).toBeInViewport()
  })

  test('a phone moving back to the overview inside the site keeps its menus', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Desktops keep their top bar.')
    await page.goto('/location')
    // Enter, not a click: on phones the dev server's badge sits over the Home tab.
    await page.locator('nav[aria-label="Main"].fixed').getByRole('link', { name: en.nav.home }).press('Enter')
    await expect(page).toHaveURL(/\/overview$/)
    await expect(page.getByRole('banner')).not.toHaveAttribute('data-held')
    await expect(page.getByTestId('confetti')).toHaveCount(0)
  })

  test('a desktop that lands on the overview keeps its top bar', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Phones and tablets hold their menus.')
    await page.goto('/overview')
    await expect(page.getByRole('banner').getByRole('link', { name: 'P & J' })).toBeInViewport()
    await expect(page.getByTestId('confetti')).toHaveCount(0)
  })

  for (const path of ['/overview', '/agenda', '/register'].filter((href) => !isHidden(href))) {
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
