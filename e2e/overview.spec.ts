import { test, expect } from './fixtures'
import en from '../src/locale/en/translations.json'
import { weddingConfig } from '../src/configs/app'
import { getCalendarEventTimes } from '../src/libs/calendarEvent'

const EVENT = getCalendarEventTimes(new Date(weddingConfig.weddingDate))
const VENUE_ADDRESS = `${weddingConfig.location.venueName}, ${weddingConfig.location.area}`

test.describe('overview', () => {
  test('shows the heading, venue, countdown and calendar menu', async ({ page }) => {
    await page.goto('/overview')
    await expect(page.getByRole('heading', { level: 1, name: en.overview.title })).toBeVisible()
    await expect(page.getByText(weddingConfig.location.venueName, { exact: true })).toBeVisible()
    await expect(page.getByLabel(en.countdown.ariaLabel)).toBeVisible()
    await expect(page.getByRole('button', { name: en.countdown.addToCalendar })).toBeVisible()
  })

  test('tells guests no alcohol will be served', async ({ page }) => {
    await page.goto('/overview')
    await expect(page.getByRole('note')).toHaveText(en.overview.noAlcohol)
  })

  test('tells guests there is no dress code and costumes are welcome', async ({ page }) => {
    await page.goto('/overview')
    await expect(page.getByRole('region', { name: en.overview.dressCodeTitle })).toContainText(en.overview.dressCode)
  })

  test('the register call-to-action goes to /register', async ({ page }) => {
    await page.goto('/overview')
    await page.getByRole('link', { name: en.overview.registerNow }).click()
    await expect(page).toHaveURL(/\/register$/)
  })

  test('the map page is reachable from both the overview button and main navigation', async ({ page, isMobile }) => {
    await page.goto('/overview')
    if (isMobile) {
      await page.mouse.wheel(0, 200)
      await expect(page.locator('nav[aria-label="Main"].fixed')).not.toHaveAttribute('data-held')
    }
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: en.nav.map, exact: true })).toBeVisible()
    await page.getByRole('main').getByRole('link', { name: en.overview.map }).click()
    await expect(page).toHaveURL(/\/location$/)
  })

  test('add to calendar menu offers google, ical and outlook', async ({ page }) => {
    await page.goto('/overview')
    const trigger = page.getByRole('button', { name: en.countdown.addToCalendar })
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')

    const google = page.getByRole('link', { name: en.countdown.googleCalendar })
    await expect(google).toHaveAttribute('target', '_blank')
    await expect(google).toHaveAttribute('rel', /noopener/)
    await expect(google).toHaveAttribute('href', new RegExp(`dates=${EVENT.startUtc}/${EVENT.endUtc}`))
    await expect(google).toHaveAttribute('href', new RegExp(`location=${encodeURIComponent(VENUE_ADDRESS)}`))
    await expect(page.getByRole('link', { name: /Outlook/ })).toHaveAttribute(
      'href',
      new RegExp(`startdt=${encodeURIComponent(EVENT.startIso)}&enddt=${encodeURIComponent(EVENT.endIso)}`),
    )
  })

  test('ical download is a valid event on the wedding date', async ({ page }) => {
    await page.goto('/overview')
    await page.getByRole('button', { name: en.countdown.addToCalendar }).click()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: en.countdown.appleCalendar }).click(),
    ])
    expect(download.suggestedFilename()).toBe('wedding-parima-jinkawin.ics')
    const path = await download.path()
    const { readFileSync } = await import('node:fs')
    const ics = readFileSync(path, 'utf8')
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain(`DTSTART:${EVENT.startUtc}`)
    expect(ics).toContain(`DTEND:${EVENT.endUtc}`)
    expect(ics).toContain(`LOCATION:${VENUE_ADDRESS}`)
    expect(ics).toContain('END:VCALENDAR')
  })

  test('calendar menu closes on outside click', async ({ page }) => {
    await page.goto('/overview')
    const trigger = page.getByRole('button', { name: en.countdown.addToCalendar })
    await trigger.click()
    await page.mouse.click(5, 300)
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })
})
