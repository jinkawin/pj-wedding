import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import { weddingConfig } from '../src/configs/app'
import en from '../src/locale/en/translations.json'
import th from '../src/locale/th/translations.json'

const DAY_MS = 86_400_000
const WEDDING_DATE = new Date(weddingConfig.weddingDate)

const seal = (page: Page, label = en.invitation.openAria) => page.getByRole('button', { name: label })
const stage = (page: Page) => page.getByTestId('envelope-stage')

test.describe('landing', () => {
  test('hides the navbar and shows the sealed envelope', async ({ page, errors }) => {
    await page.goto('/')
    await expect(seal(page)).toBeVisible()
    await expect(stage(page)).toHaveAttribute('data-phase', 'sealed')
    await expect(page.getByText(en.invitation.tapToOpen)).toBeVisible()
    await expect(page.getByTestId('envelope-flap')).toHaveCount(4)
    await expect(page.getByRole('banner')).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('on a phone the envelope fills the screen', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Wider screens set the envelope on a table instead.')
    await page.goto('/')
    const box = await stage(page).boundingBox()
    const viewport = page.viewportSize()!
    expect(box).toEqual({ x: 0, y: 0, width: viewport.width, height: viewport.height })
  })

  test('breaking the seal folds the flaps away and hands over to the card', async ({ page, errors }) => {
    await page.goto('/')
    await seal(page).click()
    await expect(stage(page)).toHaveAttribute('data-phase', 'opening')
    await expect(stage(page)).toHaveAttribute('data-phase', 'open', { timeout: 5_000 })
    await expect(page.getByTestId('envelope-flap')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Enter Website' })).toBeVisible()
    await expect(page.getByText('Days', { exact: true })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('the opening animates only transform and opacity, so phones can keep it smooth', async ({ page }) => {
    await page.goto('/')
    await seal(page).click()
    await page.waitForTimeout(300)
    const animated = await page.evaluate(() =>
      document.getAnimations().flatMap((animation) => {
        if ('transitionProperty' in animation) return [String(animation.transitionProperty)]
        const effect = animation.effect as KeyframeEffect | null
        const keyframes = effect?.getKeyframes() ?? []

        return keyframes.flatMap((keyframe) =>
          Object.keys(keyframe).filter((key) => !['offset', 'computedOffset', 'easing', 'composite'].includes(key)),
        )
      }),
    )
    expect(animated.length).toBeGreaterThan(0)
    expect(new Set(animated)).toEqual(new Set(['transform', 'opacity']))
  })

  test('with reduced motion the envelope just fades to the card', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await seal(page).click()
    await expect(stage(page)).toHaveAttribute('data-phase', 'open', { timeout: 1_000 })
    await expect(page.getByTestId('petals')).toHaveCount(0)
    await expect(page.getByText(en.invitation.lookForward)).toHaveCSS('opacity', '1')
  })

  test('the envelope speaks the language the guest picked', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('pj_wedding_locale', 'th'))
    await page.goto('/')
    await expect(page.getByText(th.invitation.tapToOpen)).toBeVisible()
    await seal(page, th.invitation.openAria).click()
    await expect(page.getByRole('button', { name: th.invitation.enterWebsite })).toBeVisible({ timeout: 5_000 })
  })

  test('enter website navigates to overview with the navbar', async ({ page }) => {
    await page.goto('/')
    await seal(page).click()
    await page.getByRole('button', { name: 'Enter Website' }).click({ timeout: 10_000 })
    await expect(page).toHaveURL(/\/overview$/)
    await expect(page.getByRole('banner')).toBeVisible()
  })

  test('countdown shows zeros after the wedding date', async ({ page }) => {
    await page.clock.install({ time: new Date(WEDDING_DATE.getTime() + DAY_MS) })
    await page.goto('/')
    await seal(page).click()
    const countdown = page.getByLabel('Time until the wedding')
    await expect(countdown).toBeVisible({ timeout: 10_000 })
    await expect(countdown).toHaveText(/^00Days:00Hours:00Min:00Sec$/)
  })

  test('countdown shows 1 day when 25 hours remain', async ({ page }) => {
    await page.clock.install({ time: new Date(WEDDING_DATE.getTime() - (DAY_MS + 3_600_000)) })
    await page.goto('/')
    await seal(page).click()
    const countdown = page.getByLabel('Time until the wedding')
    await expect(countdown).toBeVisible({ timeout: 10_000 })
    await expect(countdown).toHaveText(/^01Days:0[01]Hours:/)
  })
})
