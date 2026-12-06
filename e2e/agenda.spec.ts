import { test, expect } from './fixtures'
import { hiddenReason, isHidden } from './pageFlags'
import en from '../src/locale/en/translations.json'
import { AGENDA_EVENTS } from '../src/data/agendaData'
import { weddingConfig } from '../src/configs/app'
import { formatWeddingDateText } from '../src/libs/weddingDateText'

test.skip(isHidden('/agenda'), hiddenReason('/agenda'))

test.describe('agenda', () => {
  test('lists every event in data order', async ({ page }) => {
    await page.goto('/agenda')
    const titles = await page.getByRole('heading', { level: 3 }).allInnerTexts()
    expect(titles).toEqual(AGENDA_EVENTS.map((e) => e.titleDefault))
  })

  test('has no session filter buttons', async ({ page }) => {
    await page.goto('/agenda')
    await expect(page.getByRole('main').getByRole('button', { name: /All Events|Morning|Evening/i })).toHaveCount(0)
  })

  test('shows the date banner and the event times', async ({ page }) => {
    await page.goto('/agenda')
    await expect(page.getByText(formatWeddingDateText(new Date(weddingConfig.weddingDate), 'en').dateText).first()).toBeVisible()
    for (const e of AGENDA_EVENTS) {
      await expect(page.getByText(e.time, { exact: true })).toBeVisible()
    }
  })

  test('highlighted events carry a highlight badge', async ({ page }) => {
    await page.goto('/agenda')
    const highlighted = AGENDA_EVENTS.filter((e) => e.highlight).length
    await expect(page.getByText('★ Highlight')).toHaveCount(highlighted)
  })

  test('has an add-to-calendar menu', async ({ page }) => {
    await page.goto('/agenda')
    await page.getByRole('button', { name: en.countdown.addToCalendar }).click()
    await expect(page.getByRole('link', { name: en.countdown.googleCalendar })).toBeVisible()
  })
})
