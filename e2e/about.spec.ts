import { test, expect } from './fixtures'
import { hiddenReason, isHidden } from './pageFlags'
import en from '../src/locale/en/translations.json'

test.skip(isHidden('/about'), hiddenReason('/about'))

test.describe('about', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/about')
  })

  test('overview tab shows both profiles', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 2, name: en.about.bride.name })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: en.about.groom.name })).toBeVisible()
  })

  test('each profile shows its family as bullets, work and motto', async ({ page }) => {
    for (const person of [en.about.bride, en.about.groom]) {
      for (const line of person.family.split('\n')) {
        await expect(page.getByRole('listitem').filter({ hasText: line })).toBeVisible()
      }
      await expect(page.getByRole('listitem').filter({ hasText: person.work })).toBeVisible()
      await expect(page.getByText(person.motto)).toBeVisible()
    }
  })

  test('bride tab shows only the bride', async ({ page }) => {
    await page.getByRole('button', { name: en.about.tabs.bride }).click()
    await expect(page.getByRole('heading', { level: 2, name: en.about.bride.name })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: en.about.groom.name })).toHaveCount(0)
  })

  test('groom tab shows only the groom', async ({ page }) => {
    await page.getByRole('button', { name: en.about.tabs.groom }).click()
    await expect(page.getByRole('heading', { level: 2, name: en.about.groom.name })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: en.about.bride.name })).toHaveCount(0)
  })

  test('story tab shows the story and hides the profiles', async ({ page }) => {
    await page.getByRole('button', { name: en.about.tabs.story }).click()
    await expect(page.getByRole('heading', { level: 2, name: en.about.story.title })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: en.about.bride.name })).toHaveCount(0)
  })

  test('story tab lists every question with both answers', async ({ page }) => {
    await page.getByRole('button', { name: en.about.tabs.story }).click()
    const questions = Object.values(en.about.story.qa)
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(questions.length)
    for (const { question, bride, groom } of questions) {
      const item = page.getByRole('listitem').filter({ hasText: question })
      await expect(item).toContainText(bride)
      await expect(item).toContainText(groom)
    }
  })

  test('profile images load', async ({ page }) => {
    const images = page.locator('main img')
    await expect
      .poll(() => images.evaluateAll((imgs) => (imgs as HTMLImageElement[]).every((i) => i.complete)))
      .toBe(true)
    const broken = await images.evaluateAll((imgs) =>
      (imgs as HTMLImageElement[]).filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc),
    )
    expect(broken).toEqual([])
  })
})
