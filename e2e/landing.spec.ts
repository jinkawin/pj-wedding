import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import { weddingConfig } from '../src/configs/app'
import en from '../src/locale/en/translations.json'
import th from '../src/locale/th/translations.json'

const DAY_MS = 86_400_000
const WEDDING_DATE = new Date(weddingConfig.weddingDate)

const seal = (page: Page, label = en.invitation.openAria) => page.getByRole('button', { name: label })
const stage = (page: Page) => page.getByTestId('envelope-stage')
const bottomMenu = (page: Page) => page.locator('nav[aria-label="Main"].fixed')

// Phones and tablets: the overview itself rises out of the envelope. Desktops keep the invitation card.
const PHONES_ONLY = 'Desktops keep the invitation card and its Enter website button.'
const DESKTOPS_ONLY = 'Phones and tablets go straight to the overview.'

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

  test.describe('on a phone', () => {
    test.beforeEach(({ isMobile }) => test.skip(!isMobile, PHONES_ONLY))

    test('breaking the seal folds the flaps away and the overview rises out as the card', async ({ page, errors }) => {
      await page.goto('/')
      await seal(page).click()
      await expect(stage(page)).toHaveAttribute('data-phase', 'opening')
      await expect(page).toHaveURL(/\/overview$/)
      await expect(stage(page)).toHaveAttribute('data-phase', 'open', { timeout: 5_000 })
      await expect(page.getByTestId('envelope-flap')).toHaveCount(0)
      await expect(stage(page)).toHaveCount(0)
      await expect(page.getByRole('heading', { level: 1, name: en.overview.title })).toBeVisible()
      await expect(page.getByRole('button', { name: en.invitation.enterWebsite })).toHaveCount(0)
      // The top bar is held out of the page, so the card starts at the very top.
      expect((await page.locator('main').first().boundingBox())!.y).toBe(0)
      expect(errors).toEqual([])
    })

    test('the petals keep falling over the overview after the envelope has gone', async ({ page }) => {
      await page.goto('/')
      await seal(page).click()
      await expect(stage(page)).toHaveCount(0, { timeout: 5_000 })
      await expect(page.getByTestId('petals')).toHaveCount(1)
    })

    test('the top bar and the bottom menu wait for the guest to scroll down, then stay', async ({ page }) => {
      const brand = page.getByRole('banner').getByRole('link', { name: 'P & J' })
      await page.goto('/')
      await seal(page).click()
      await expect(stage(page)).toHaveCount(0, { timeout: 5_000 })

      await expect(page.getByRole('banner')).toHaveAttribute('data-held', '')
      await expect(brand).not.toBeInViewport()
      await expect(bottomMenu(page)).toHaveAttribute('data-held', '')
      await expect(bottomMenu(page)).not.toBeInViewport()
      await page.mouse.wheel(0, 300)
      await expect(page.getByRole('banner')).not.toHaveAttribute('data-held')
      await expect(brand).toBeInViewport()
      await expect(bottomMenu(page)).not.toHaveAttribute('data-held')
      await expect(bottomMenu(page)).toBeInViewport()

      await page.mouse.wheel(0, -1000)
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
      await expect(brand).toBeInViewport()
      await expect(bottomMenu(page)).toBeInViewport()
    })

    test('the held-back menus come in for a keyboard user', async ({ page }) => {
      await page.goto('/')
      await seal(page).click()
      await expect(stage(page)).toHaveCount(0, { timeout: 5_000 })

      await bottomMenu(page).getByRole('link', { name: en.nav.home }).focus()
      await expect(bottomMenu(page)).not.toHaveAttribute('data-held')
      await expect(bottomMenu(page)).toBeInViewport()
      await expect(page.getByRole('banner').getByRole('link', { name: 'P & J' })).toBeInViewport()
    })

    test('going back after leaving the overview shows the overview, not the sealed envelope', async ({ page }) => {
      await page.goto('/')
      await seal(page).click()
      await expect(stage(page)).toHaveCount(0, { timeout: 5_000 })
      await page.getByRole('link', { name: en.overview.registerNow }).click()
      await expect(page).toHaveURL(/\/register$/)

      await page.goBack()
      await expect(page).toHaveURL(/\/overview$/)
      await expect(page.getByRole('heading', { level: 1, name: en.overview.title })).toBeVisible()
      await expect(stage(page)).toHaveCount(0)
    })

    test('with reduced motion the envelope just fades to the overview', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/')
      await seal(page).click()
      await expect(stage(page)).toHaveCount(0, { timeout: 1_000 })
      await expect(page.getByTestId('petals')).toHaveCount(0)
      await expect(page.getByRole('heading', { level: 1, name: en.overview.title })).toBeVisible()
    })

    test('the overview speaks the language the guest picked', async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('pj_wedding_locale', 'th'))
      await page.goto('/')
      await expect(page.getByText(th.invitation.tapToOpen)).toBeVisible()
      await seal(page, th.invitation.openAria).click()
      await expect(stage(page)).toHaveCount(0, { timeout: 5_000 })
      await expect(page.getByText(th.overview.noAlcohol)).toBeVisible()
    })
  })

  test.describe('on a desktop', () => {
    test.beforeEach(({ isMobile }) => test.skip(isMobile, DESKTOPS_ONLY))

    test('breaking the seal folds the flaps away and hands over to the invitation card', async ({ page, errors }) => {
      await page.goto('/')
      await seal(page).click()
      await expect(stage(page)).toHaveAttribute('data-phase', 'opening')
      await expect(stage(page)).toHaveAttribute('data-phase', 'open', { timeout: 5_000 })
      await expect(page).toHaveURL(/\/$/)
      await expect(page.getByTestId('envelope-flap')).toHaveCount(0)
      await expect(page.getByTestId('petals')).toHaveCount(1)
      await expect(page.getByRole('button', { name: en.invitation.enterWebsite })).toBeVisible()
      await expect(page.getByTestId('invitation-card').getByText(en.countdown.days, { exact: true })).toBeVisible()
      expect(errors).toEqual([])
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
      await page.getByRole('button', { name: en.invitation.enterWebsite }).click({ timeout: 10_000 })
      await expect(page).toHaveURL(/\/overview$/)
      await expect(page.getByRole('banner')).toBeVisible()
    })

    test('countdown shows zeros after the wedding date', async ({ page }) => {
      await page.clock.install({ time: new Date(WEDDING_DATE.getTime() + DAY_MS) })
      await page.goto('/')
      await seal(page).click()
      const countdown = page.getByTestId('invitation-card').getByLabel(en.countdown.ariaLabel)
      await expect(countdown).toBeVisible({ timeout: 10_000 })
      await expect(countdown).toHaveText(/^00Days:00Hours:00Min:00Sec$/)
    })

    test('countdown shows 1 day when 25 hours remain', async ({ page }) => {
      await page.clock.install({ time: new Date(WEDDING_DATE.getTime() - (DAY_MS + 3_600_000)) })
      await page.goto('/')
      await seal(page).click()
      const countdown = page.getByTestId('invitation-card').getByLabel(en.countdown.ariaLabel)
      await expect(countdown).toBeVisible({ timeout: 10_000 })
      await expect(countdown).toHaveText(/^01Days:0[01]Hours:/)
    })
  })
})
