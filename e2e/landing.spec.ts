import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import { LOCALES } from './routes'
import en from '../src/locale/en/translations.json'
import th from '../src/locale/th/translations.json'

const seal = (page: Page, label = en.invitation.openAria) => page.getByRole('button', { name: label })
const stage = (page: Page) => page.getByTestId('envelope-stage')
const bottomMenu = (page: Page) => page.locator('nav[aria-label="Main"].fixed')

const PHONES_ONLY = 'Desktops always show their top bar and have no bottom menu.'
const DESKTOPS_ONLY = 'Phones and tablets hold their menus back until the guest scrolls.'

const skip = (page: Page, label = en.invitation.tapToSkip) => page.getByRole('button', { name: label })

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

  test('shows a floating mute toggle during the envelope without opening it', async ({ page }) => {
    await page.goto('/')
    const muteBtn = page.getByRole('button', { name: en.music.mute })
    await expect(muteBtn).toBeVisible()
    await muteBtn.click()
    await expect(page.getByRole('button', { name: en.music.unmute })).toBeVisible()
    await expect(stage(page)).toHaveAttribute('data-phase', 'sealed')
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
    // The flaps, the words and the wreath all have their animations by now, started or waiting their turn.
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

  test('with reduced motion the envelope just fades to the overview', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await seal(page).click()
    await expect(stage(page)).toHaveCount(0, { timeout: 1_000 })
    await expect(page.getByTestId('confetti')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: en.overview.title })).toBeVisible()
  })

  test('the overview speaks the language the guest picked', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('pj_wedding_locale', 'th'))
    await page.goto('/')
    await expect(page.getByText(th.invitation.tapToOpen)).toBeVisible()
    await seal(page, th.invitation.openAria).click()
    await skip(page, th.invitation.tapToSkip).click()
    await expect(stage(page)).toHaveCount(0)
    await expect(page.getByText(th.overview.noAlcohol)).toBeVisible()
  })

  test('going back after leaving the overview shows the overview, not the sealed envelope', async ({ page }) => {
    await page.goto('/')
    await seal(page).click()
    await skip(page).click()
    await expect(stage(page)).toHaveCount(0)
    await page.getByRole('link', { name: en.overview.registerNow }).click()
    await expect(page).toHaveURL(/\/register$/)

    await page.goBack()
    await expect(page).toHaveURL(/\/overview$/)
    await expect(page.getByRole('heading', { level: 1, name: en.overview.title })).toBeVisible()
    await expect(stage(page)).toHaveCount(0)
  })

  test('every line of the card fits inside the envelope, in every language', async ({ page }) => {
    test.slow()
    await page.goto('/')
    for (const { code } of LOCALES) {
      await page.evaluate((locale) => localStorage.setItem('pj_wedding_locale', locale), code)
      await page.goto('/')
      await stage(page).locator('> button').click()
      const overflowing = await page.getByTestId('opening-card').evaluate((card) => {
        const { left, right, width } = card.getBoundingClientRect()

        return Array.from(card.querySelectorAll('p')).flatMap((line) => {
          const words = document.createRange()
          words.selectNodeContents(line)
          const box = words.getBoundingClientRect()

          return box.left < left + width * 0.06 || box.right > right - width * 0.06 ? [line.textContent] : []
        })
      })
      expect(overflowing, code).toEqual([])
      await page.goto('/location')
    }
  })

  test.describe('on a phone', () => {
    test.beforeEach(({ isMobile }) => test.skip(!isMobile, PHONES_ONLY))

    test('breaking the seal folds the flaps away, tells the story and ends on the overview', async ({ page, errors }) => {
      await page.goto('/')
      await seal(page).click()
      await expect(stage(page)).toHaveAttribute('data-phase', 'opening')
      await expect(page).toHaveURL(/\/overview$/)
      await expect(stage(page)).toHaveAttribute('data-phase', 'telling')
      await expect(page.getByTestId('envelope-flap')).toHaveCount(0)
      await expect(page.getByTestId('opening-card')).toContainText(en.invitation.groom)
      await expect(stage(page)).toHaveCount(0, { timeout: 20_000 })
      await expect(page.getByRole('heading', { level: 1, name: en.overview.title })).toBeVisible()
      // The top bar is held out of the page, so the card starts at the very top.
      expect((await page.locator('main').first().boundingBox())!.y).toBe(0)
      expect(errors).toEqual([])
    })

    test('the confetti keeps falling over the overview after the envelope has gone', async ({ page }) => {
      await page.goto('/')
      await seal(page).click()
      await skip(page).click()
      await expect(stage(page)).toHaveCount(0)
      await expect(page.getByTestId('confetti')).toHaveCount(1)
    })

    test('the top bar hides the brand and bottom menu while keeping mute and language visible until scroll', async ({ page }) => {
      const brand = page.getByRole('banner').getByRole('link', { name: 'P & J' })
      await page.goto('/')
      await seal(page).click()
      await skip(page).click()
      await expect(stage(page)).toHaveCount(0)

      await expect(page.getByRole('banner')).toHaveAttribute('data-held', '')
      await expect(brand).not.toBeInViewport()
      await expect(page.getByRole('banner').getByRole('button', { name: en.music.mute })).toBeInViewport()
      await expect(page.getByRole('banner').getByRole('button', { name: /EN/ })).toBeInViewport()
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
      await skip(page).click()
      await expect(stage(page)).toHaveCount(0)

      await bottomMenu(page).getByRole('link', { name: en.nav.home }).focus()
      await expect(bottomMenu(page)).not.toHaveAttribute('data-held')
      await expect(bottomMenu(page)).toBeInViewport()
      await expect(page.getByRole('banner').getByRole('link', { name: 'P & J' })).toBeInViewport()
    })
  })

  test.describe('on a desktop', () => {
    test.beforeEach(({ isMobile }) => test.skip(isMobile, DESKTOPS_ONLY))

    test('the opening ends on the overview, with its top bar in place', async ({ page, errors }) => {
      await page.goto('/')
      await seal(page).click()
      await expect(stage(page)).toHaveCount(0, { timeout: 20_000 })
      await expect(page).toHaveURL(/\/overview$/)
      await expect(page.getByRole('heading', { level: 1, name: en.overview.title })).toBeVisible()
      await expect(page.getByRole('banner')).toBeInViewport()
      await expect(page.getByTestId('confetti')).toHaveCount(1)
      expect(errors).toEqual([])
    })
  })
})
