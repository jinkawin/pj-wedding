import path from 'node:path'
import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import { hiddenReason, isHidden } from './pageFlags'
import en from '../src/locale/en/translations.json'

const text = en.blessings
const SAMPLE_IMAGE = path.resolve(__dirname, '../public/images/gallery/2017_11.jpg')
const JPEG_START = Buffer.from([0xff, 0xd8, 0xff])
const SAVED = '{"ok":true,"blessing":{"id":"justSentBlessing"}}'
const REFUSED = '{"ok":false,"reason":"unavailable"}'

test.skip(isHidden('/blessings'), hiddenReason('/blessings'))

/** Answers the list from the test, and serves every Drive thumbnail from a local image. */
async function showBlessings(page: Page, ids: string[]) {
  await page.route('**/api/blessings', (route) => route.fulfill({ json: { photos: ids.map((id) => ({ id })) } }))
  await page.route('https://drive.google.com/thumbnail**', (route) => route.fulfill({ path: SAMPLE_IMAGE }))
}

/**
 * Answers the upload server action from the test, so no test can ever write to a real Drive: the JPEG's first bytes are
 * broken, which the server refuses before contacting the script, and its answer is then rewritten to the one we want.
 */
async function answerUploads(page: Page, answer: string) {
  await page.route('**/blessings', async (route) => {
    const request = route.request()
    if (request.method() !== 'POST' || !request.headers()['next-action']) return route.fallback()

    const body = Buffer.from(request.postDataBuffer() ?? Buffer.alloc(0))
    const jpegAt = body.indexOf(JPEG_START)
    expect(jpegAt, 'the page should send a JPEG').toBeGreaterThan(-1)
    body.fill(0, jpegAt, jpegAt + JPEG_START.length)

    const response = await route.fetch({ postData: body })
    const invalid = '{"ok":false,"reason":"invalid"}'
    const reply = await response.text()
    expect(reply, 'the server should refuse the broken drawing').toContain(invalid)
    await route.fulfill({ response, body: reply.replace(invalid, answer) })
  })
}

const pad = (page: Page) => page.getByRole('img', { name: text.padLabel })
const sendButton = (page: Page) => page.getByRole('button', { name: text.send })
const blessings = (page: Page) => page.getByRole('img', { name: text.imageAlt })

async function write(page: Page) {
  await pad(page).scrollIntoViewIfNeeded()
  const box = await pad(page).boundingBox()
  if (!box) throw new Error('the pad is not on the page')
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.7, { steps: 10 })
  await page.mouse.up()
}

/** Whether the middle of the page, which `write` crosses, has ink on it. */
const isMiddleInked = (page: Page) =>
  pad(page).evaluate((canvas: HTMLCanvasElement) => {
    const [red] = canvas.getContext('2d')!.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data

    return red < 128
  })

test.describe('blessings', () => {
  test('invites the first blessing, and cannot send a blank page', async ({ page }) => {
    await showBlessings(page, [])
    await page.goto('/blessings')
    await expect(page.getByRole('heading', { level: 1, name: text.title })).toBeVisible()
    await expect(page.getByText(text.empty)).toBeVisible()
    await expect(sendButton(page)).toBeDisabled()
  })

  test('shows what other guests wrote', async ({ page }) => {
    await showBlessings(page, ['blessingNumber2', 'blessingNumber1'])
    await page.goto('/blessings')
    await expect(blessings(page)).toHaveCount(2)
    await expect(blessings(page).first()).toHaveAttribute('src', /blessingNumber2/)
  })

  test('inks the paper where the guest writes, and can undo it', async ({ page }) => {
    await showBlessings(page, [])
    await page.goto('/blessings')
    // The canvas is see-through, which reads as black, until the page has loaded and laid the paper.
    await expect.poll(() => isMiddleInked(page)).toBe(false)
    await write(page)
    expect(await isMiddleInked(page)).toBe(true)

    await page.getByRole('button', { name: text.undo }).click()
    await expect.poll(() => isMiddleInked(page)).toBe(false)
    await expect(sendButton(page)).toBeDisabled()
  })

  test('can restore a cleared pad with Undo', async ({ page }) => {
    await showBlessings(page, [])
    await page.goto('/blessings')
    await expect.poll(() => isMiddleInked(page)).toBe(false)
    await write(page)
    expect(await isMiddleInked(page)).toBe(true)

    await page.getByRole('button', { name: text.clear }).click()
    await expect.poll(() => isMiddleInked(page)).toBe(false)
    await expect(page.getByRole('status')).toHaveText(text.clearedNotice)

    await page.getByRole('button', { name: text.undo }).click()
    await expect.poll(() => isMiddleInked(page)).toBe(true)
    await expect(sendButton(page)).toBeEnabled()
  })

  test('puts a sent blessing on the page at once, before the older ones', async ({ page }) => {
    await showBlessings(page, ['blessingNumber1'])
    await answerUploads(page, SAVED)
    await page.goto('/blessings')
    await write(page)
    await sendButton(page).click()

    await expect(page.getByRole('status')).toHaveText(text.sent)
    await expect(blessings(page)).toHaveCount(2)
    await expect(blessings(page).first()).toHaveAttribute('src', /^blob:/)
    await expect.poll(() => isMiddleInked(page)).toBe(false)

    // The list still lacks the new blessing, as the server's minute-old copy would.
    await page.reload()
    await expect(blessings(page)).toHaveCount(2)
    await expect(blessings(page).first()).toHaveAttribute('src', /justSentBlessing/)
  })

  test('keeps the writing when it could not be sent', async ({ page }) => {
    await showBlessings(page, [])
    await answerUploads(page, REFUSED)
    await page.goto('/blessings')
    await write(page)
    await sendButton(page).click()

    await expect(page.getByRole('status')).toHaveText(text.failed)
    expect(await isMiddleInked(page)).toBe(true)
    await expect(sendButton(page)).toBeEnabled()
  })
})
