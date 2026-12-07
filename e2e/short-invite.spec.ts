import { test, expect } from './fixtures'

// Real lookups need the Google Sheet (src/libs/inviteLookup.test.ts covers them with a stand-in), so these
// only use links that are rejected before any lookup and can never reach a real sheet.
test.describe('short invite links', () => {
  for (const path of ['/i/abc', '/i/not-an-id!', `/i/${'a'.repeat(40)}`]) {
    test(`${path} opens the plain invitation`, async ({ page }) => {
      const response = await page.request.get(path, { maxRedirects: 0 })
      expect(response.status()).toBe(307)
      expect(new URL(response.headers().location).pathname).toBe('/')
      expect(new URL(response.headers().location).search).toBe('')

      await page.goto(path)
      await expect(page).toHaveURL(/\/$/)
    })
  }
})
