import { test, expect } from './fixtures'
import { HIDDEN_PAGES, VISIBLE, navLabel } from './pageFlags'
import { NAV_ITEMS } from '../src/components/navigation/navItems'
import en from '../src/locale/en/translations.json'

const hiddenItems = NAV_ITEMS.filter((item) => HIDDEN_PAGES.includes(item.href))

test.describe('page flags', () => {
  test.skip(hiddenItems.length === 0, 'no page is turned off by a DISABLE_PAGE_* or ENABLE_PAGE_* flag in the env files')

  for (const item of hiddenItems) {
    test(`${item.href} shows not found while its flag turns it off`, async ({ page, errors }) => {
      const response = await page.goto(item.href)
      expect(response?.status()).toBe(404)
      errors.length = 0
    })
  }

  test('hidden pages are left out of the desktop menu', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop nav is hidden below lg')
    await page.goto('/overview')
    const nav = page.getByRole('banner').getByRole('navigation', { name: 'Main' })
    await expect(nav.getByRole('link')).toHaveText(VISIBLE.all.map((item) => navLabel(item.key)))
  })

  test('hidden pages are left out of the tab bar and the More sheet', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'tab bar only below lg')
    await page.goto('/overview')
    const tabBar = page.getByRole('navigation', { name: 'Main' })
    await expect(tabBar.getByRole('link')).toHaveText(VISIBLE.primary.map((item) => navLabel(item.key)))

    const more = tabBar.getByRole('button', { name: en.nav.more })
    if (VISIBLE.more.length === 0) {
      await expect(more).toHaveCount(0)

      return
    }
    await more.click()
    await expect(page.getByRole('dialog', { name: en.nav.more }).getByRole('link')).toHaveText(
      VISIBLE.more.map((item) => navLabel(item.key)),
    )
  })
})
