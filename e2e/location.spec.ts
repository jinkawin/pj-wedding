import { test, expect } from './fixtures'
import en from '../src/locale/en/translations.json'
import { weddingConfig } from '../src/configs/app'
import { formatWeddingDateText } from '../src/libs/weddingDateText'

const { venueName, mapsEmbedUrl, directMapsUrl } = weddingConfig.location
const { dateText, timeText } = formatWeddingDateText(new Date(weddingConfig.weddingDate), 'en')

test.describe('location', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/www.google.com/maps/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>map</body></html>' }),
    )
    await page.goto('/location')
  })

  test('shows the venue name under the title and on the map card, with the date', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: en.location.title })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: venueName })).toBeVisible()
    await expect(page.getByText(dateText, { exact: true })).toBeVisible()
    await expect(page.getByText(timeText, { exact: true })).toBeVisible()
    await expect(page.getByText(venueName, { exact: true })).toHaveCount(2)
  })

  test('embeds the configured map', async ({ page }) => {
    const frame = page.getByTitle('Wedding Venue Location Map')
    await expect(frame).toBeVisible()
    await expect(frame).toHaveAttribute('src', mapsEmbedUrl)
  })

  test('the map and the button both open Google Maps in a new tab, safely', async ({ page }) => {
    const links = page.getByRole('link', { name: en.location.openMaps })
    await expect(links).toHaveCount(2)
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('href', directMapsUrl)
      await expect(link).toHaveAttribute('target', '_blank')
      await expect(link).toHaveAttribute('rel', /noopener/)
    }
  })

  test('shows the tap-to-open map hint overlay, copies the address, and shows arrival details', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await expect(page.getByText(en.location.tapToOpenMap)).toBeVisible()
    await expect(page.getByRole('heading', { name: en.location.parkingTitle })).toBeVisible()
    await expect(page.getByRole('heading', { name: en.location.taxiTitle })).toBeVisible()

    await page.getByRole('button', { name: en.location.copyAddress }).click()
    await expect(page.getByRole('button', { name: en.location.copied })).toBeVisible()
  })

  test('tapping the middle of the map opens Google Maps', async ({ page, context }) => {
    await context.route(
      (url) => url.href === directMapsUrl,
      (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>maps</body></html>' }),
    )
    const box = await page.getByTitle('Wedding Venue Location Map').boundingBox()
    if (!box) throw new Error('The map has no size')
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.mouse.click(box.x + box.width / 2, box.y + box.height / 2),
    ])
    await expect(popup).toHaveURL(directMapsUrl)
  })
})
