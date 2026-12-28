import { test, expect } from '@playwright/test'
import en from '../src/locale/en/translations.json'

test.describe('not found', () => {
  test('an unknown address answers 404 and leads back to the overview', async ({ page }) => {
    const response = await page.goto('/no-such-page')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1, name: en.notFound.title })).toBeVisible()
    await page.getByRole('link', { name: en.notFound.backHome }).click()
    await expect(page).toHaveURL(/\/overview$/)
  })
})
