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

/** Replaces the camera with a moving 1280×720 test picture, so the page gets a real video stream in any browser. */
async function fakeCamera(page: Page) {
  await page.addInitScript(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1280
    canvas.height = 720
    const context = canvas.getContext('2d')
    let hue = 0
    setInterval(() => {
      if (!context) return
      hue = (hue + 9) % 360
      context.fillStyle = `hsl(${hue} 55% 55%)`
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = '#fff'
      context.fillRect(560, 280, 160, 160)
    }, 40)
    navigator.mediaDevices.getUserMedia = () => Promise.resolve(canvas.captureStream(25))
  })
}

/**
 * Answers the upload server action from the test, so no test can ever write to a real Drive. The request is forwarded
 * with the JPEG's first bytes broken, which the server refuses before contacting the script; its real answer is then
 * rewritten to the outcome we want. Returns each request body the page sent.
 */
async function answerUploads(page: Page, outcome: 'saved' | 'refused') {
  const sent: Buffer[] = []
  await page.route('**/guest-photos', async (route) => {
    const request = route.request()
    // Anything else, such as the wall list, goes on to the other handlers, so the real script is never asked.
    if (request.method() !== 'POST' || !request.headers()['next-action']) return route.fallback()

    const body = request.postDataBuffer() ?? Buffer.alloc(0)
    const jpegAt = body.indexOf(JPEG_START)
    expect(jpegAt, 'the page should send a JPEG').toBeGreaterThan(-1)
    sent.push(body)
    const broken = Buffer.from(body)
    broken.fill(0, jpegAt, jpegAt + JPEG_START.length)

    const response = await route.fetch({ postData: broken })
    const invalid = '{"ok":false,"reason":"invalid"}'
    const text = await response.text()
    expect(text, 'the server should refuse the broken photo').toContain(invalid)
    const answer = outcome === 'saved' ? '{"ok":true}' : '{"ok":false,"reason":"unavailable"}'
    await route.fulfill({ response, body: text.replace(invalid, answer) })
  })

  return sent
}

/** Types a nickname and opens the camera, as a first-time guest does. */
async function openCameraAs(page: Page, nickname: string) {
  await page.goto('/guest-photos')
  await page.getByLabel(gp.nicknameLabel).fill(nickname)
  await page.getByRole('button', { name: gp.openCamera }).click()
  await expect(page.getByRole('button', { name: gp.snap })).toBeEnabled()
}

test.describe('guest photos', () => {
  test('asks the nickname first, and invites the first photo when the wall is empty', async ({ page }) => {
    await showWall(page, [])
    await page.goto('/guest-photos')
    await expect(page.getByRole('heading', { level: 1, name: gp.title })).toBeVisible()
    await expect(page.getByLabel(gp.nicknameLabel)).toBeVisible()
    await expect(page.getByRole('button', { name: gp.openCamera })).toBeDisabled()
    await expect(page.getByText(gp.empty)).toBeVisible()
  })

  test('offers no way to pick photos from the phone', async ({ page }) => {
    await showWall(page, [])
    await fakeCamera(page)
    await openCameraAs(page, 'Ploy')
    await expect(page.locator('input[type=file]')).toHaveCount(0)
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

  test('takes a 4:3 photo and sends it straight away under the nickname', async ({ page }) => {
    await showWall(page, [])
    await fakeCamera(page)
    const sent = await answerUploads(page, 'saved')
    await openCameraAs(page, 'Ploy')

    await page.getByRole('button', { name: gp.snap }).click()
    await expect(page.getByRole('status')).toHaveText(gp.sent)
    expect(sent).toHaveLength(1)
    expect(sent[0].length).toBeLessThan(MAX_PHOTO_BYTES + 10_000)
    expect(sent[0].toString('latin1')).toMatch(/name="[^"]*nickname"\r\n\r\nPloy\r\n/)

    const shot = page.getByRole('img', { name: gp.yourPhoto })
    const [width, height] = await shot.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])
    expect(width / height).toBeCloseTo(4 / 3, 2)
    await expect(page.getByText('9 photos left')).toBeVisible()

    await page.getByRole('button', { name: gp.another }).click()
    await expect(page.getByRole('button', { name: gp.snap })).toBeEnabled()
  })

  test('remembers the nickname on the next visit', async ({ page }) => {
    await showWall(page, [])
    await fakeCamera(page)
    await openCameraAs(page, 'Ploy')
    await page.reload()
    await expect(page.getByText('Snapping as Ploy.')).toBeVisible()
    await expect(page.getByLabel(gp.nicknameLabel)).toHaveCount(0)
  })

  test('says so when a photo could not be saved, and can send it again', async ({ page }) => {
    await showWall(page, [])
    await fakeCamera(page)
    await answerUploads(page, 'refused')
    await openCameraAs(page, 'Ploy')

    await page.getByRole('button', { name: gp.snap }).click()
    await expect(page.getByRole('status')).toHaveText(gp.failed)
    await expect(page.getByRole('button', { name: gp.retry })).toBeVisible()
    await expect(page.getByRole('button', { name: gp.retake })).toBeVisible()
  })
})
