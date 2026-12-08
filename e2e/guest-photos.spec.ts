import path from 'node:path'
import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import { hiddenReason, isHidden } from './pageFlags'
import en from '../src/locale/en/translations.json'
import { MAX_PHOTO_BYTES } from '../src/app/guest-photos/limits'

const gp = en.guestPhotos
const SAMPLE_PHOTO = path.resolve(__dirname, '../public/images/gallery/2017_11.jpg')
const JPEG_START = Buffer.from([0xff, 0xd8, 0xff])

test.skip(isHidden('/guest-photos'), hiddenReason('/guest-photos'))

/** Answers the wall list from the test, and serves every Drive thumbnail from a local photo. */
async function showWall(page: Page, ids: string[]) {
  await page.route('**/api/guest-photos', (route) => route.fulfill({ json: { photos: ids.map((id) => ({ id })) } }))
  await page.route('https://drive.google.com/thumbnail**', (route) => route.fulfill({ path: SAMPLE_PHOTO }))
}

/**
 * Answers the upload server action from the test, so no test can ever write to a real Drive. The request is forwarded
 * with the JPEG's first bytes broken, which the server refuses before contacting the script; its real answer is then
 * rewritten to the outcome we want. Returns the size of each photo the page sent.
 */
async function answerUploads(page: Page, outcome: 'saved' | 'refused') {
  const sentSizes: number[] = []
  await page.route('**/guest-photos', async (route) => {
    const request = route.request()
    if (request.method() !== 'POST' || !request.headers()['next-action']) return route.continue()

    const body = request.postDataBuffer() ?? Buffer.alloc(0)
    const jpegAt = body.indexOf(JPEG_START)
    expect(jpegAt, 'the page should send a JPEG').toBeGreaterThan(-1)
    sentSizes.push(body.length)
    const broken = Buffer.from(body)
    broken.fill(0, jpegAt, jpegAt + JPEG_START.length)

    const response = await route.fetch({ postData: broken })
    const invalid = '{"ok":false,"reason":"invalid"}'
    const text = await response.text()
    expect(text, 'the server should refuse the broken photo').toContain(invalid)
    const answer = outcome === 'saved' ? '{"ok":true}' : '{"ok":false,"reason":"unavailable"}'
    await route.fulfill({ response, body: text.replace(invalid, answer) })
  })

  return sentSizes
}

test.describe('guest photos', () => {
  test('invites the first photo when the wall is empty', async ({ page }) => {
    await showWall(page, [])
    await page.goto('/guest-photos')
    await expect(page.getByRole('heading', { level: 1, name: gp.title })).toBeVisible()
    await expect(page.getByRole('button', { name: gp.share })).toBeVisible()
    await expect(page.getByText(gp.empty)).toBeVisible()
  })

  test('shows approved photos as a wall, and as a slideshow', async ({ page }) => {
    await showWall(page, ['approvedPhoto01', 'approvedPhoto02', 'approvedPhoto03'])
    await page.goto('/guest-photos')
    const photos = page.getByRole('main').getByRole('img', { name: gp.photoAlt })
    await expect(photos).toHaveCount(3)
    await expect(photos.first()).toHaveJSProperty('complete', true)

    await page.getByRole('button', { name: gp.viewSlideshow }).click()
    await expect(page.getByRole('button', { name: gp.viewSlideshow })).toHaveAttribute('aria-pressed', 'true')
    await expect(photos).toHaveCount(1)
    await expect(page.getByRole('button', { name: gp.fullscreen })).toBeVisible()
  })

  test('shrinks a photo, sends it, and thanks the guest', async ({ page }) => {
    await showWall(page, [])
    const sentSizes = await answerUploads(page, 'saved')
    await page.goto('/guest-photos')

    const chooser = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: gp.share }).click()
    await (await chooser).setFiles(SAMPLE_PHOTO)

    await expect(page.getByRole('status')).toHaveText(gp.thanks)
    expect(sentSizes).toHaveLength(1)
    expect(sentSizes[0]).toBeLessThan(MAX_PHOTO_BYTES + 10_000)
  })

  test('says so when a photo could not be saved', async ({ page }) => {
    await showWall(page, [])
    await answerUploads(page, 'refused')
    await page.goto('/guest-photos')

    const chooser = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: gp.share }).click()
    await (await chooser).setFiles(SAMPLE_PHOTO)

    await expect(page.getByRole('status')).toHaveText(gp.failed)
    await expect(page.getByRole('button', { name: gp.share })).toBeEnabled()
  })
})
