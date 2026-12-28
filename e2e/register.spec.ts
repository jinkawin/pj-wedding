import path from 'node:path'
import { loadEnvConfig } from '@next/env'
import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import en from '../src/locale/en/translations.json'
import { MAX_CHILDREN, MAX_FOLLOWERS } from '../src/app/register/usecase'
import { readInviteSecret, signInviteToken } from '../src/libs/inviteToken'

loadEnvConfig(path.resolve(__dirname, '..'), true)

const r = en.register

type Outcome = 'saved' | 'refused' | 'network-error' | 'slow-saved'

async function answerRsvp(page: Page, outcomes: Outcome[]) {
  const sent: unknown[] = []
  let release: () => void = () => {}
  const released = new Promise<void>((resolve) => {
    release = resolve
  })

  await page.route('**/register', async (route) => {
    const request = route.request()
    if (request.method() !== 'POST' || !request.headers()['next-action']) return route.continue()

    sent.push(JSON.parse(request.postData() ?? 'null'))
    const outcome = outcomes[Math.min(sent.length, outcomes.length) - 1]
    if (outcome === 'network-error') return route.abort()
    if (outcome === 'slow-saved') await released

    const response = await route.fetch({ postData: JSON.stringify(['not-an-rsvp']) })
    const invalid = '{"ok":false,"reason":"invalid"}'
    const body = await response.text()
    expect(body, 'the server should reject the stand-in RSVP').toContain(invalid)
    const answer = outcome === 'refused' ? '{"ok":false,"reason":"unavailable"}' : '{"ok":true}'
    await route.fulfill({ response, body: body.replace(invalid, answer) })
  })

  return { sent, release }
}

const field = (page: Page, label: string) => page.getByLabel(new RegExp(`^${label}`))
const incBtn = (page: Page, label: string) =>
  page.getByRole('button', { name: r.increaseCount.replace('{{label}}', label) })
const decBtn = (page: Page, label: string) =>
  page.getByRole('button', { name: r.decreaseCount.replace('{{label}}', label) })

async function fillNames(page: Page, name: string, nickname: string) {
  await field(page, r.nameLabel).fill(name)
  await field(page, r.nicknameLabel).fill(nickname)
}

test.describe('register', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/register')
  })

  test('shows the form with Attendance first and stepper defaults at 0', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: r.title })).toBeVisible()
    await expect(page.getByRole('button', { name: r.acceptOption })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: r.declineOption })).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('#followersCount')).toHaveText('0')
    await expect(page.locator('#childrenCount')).toHaveText('0')
    await expect(page.getByRole('button', { name: r.submitButton })).toBeVisible()
  })

  test('text fields are at least 16px so iPhones do not zoom on focus', async ({ page }) => {
    const sizes = await page
      .locator('main input')
      .evaluateAll((inputs) => inputs.map((i) => parseFloat(getComputedStyle(i).fontSize)))
    expect(sizes.length).toBeGreaterThan(0)
    expect(sizes.filter((size) => size < 16)).toEqual([])
  })

  test('empty required fields block submit and send nothing', async ({ page }) => {
    const { sent } = await answerRsvp(page, ['saved'])
    await page.getByRole('button', { name: r.submitButton }).click()
    await expect(field(page, r.nameLabel)).toBeFocused()
    await expect(page.getByText(r.submittedMessage)).toHaveCount(0)
    expect(sent).toEqual([])
  })

  test('nickname is required too', async ({ page }) => {
    await field(page, r.nameLabel).fill('John Doe')
    await page.getByRole('button', { name: r.submitButton }).click()
    await expect(field(page, r.nicknameLabel)).toBeFocused()
  })

  test('a saved attending response shows next actions and sends every answer', async ({ page }) => {
    const { sent } = await answerRsvp(page, ['saved'])
    await fillNames(page, 'John Doe', 'Johnny')
    await page.getByRole('button', { name: r.submitButton }).click()

    await expect(page.getByRole('heading', { level: 2, name: 'Thank You, Johnny!' })).toBeVisible()
    await expect(page.getByText(r.submittedMessage)).toBeVisible()
    await expect(page.getByRole('button', { name: en.countdown.addToCalendar })).toBeVisible()
    await expect(page.getByRole('link', { name: r.venueMap })).toHaveAttribute('href', '/location')
    await expect(page.getByRole('link', { name: r.writeBlessing })).toHaveAttribute('href', '/blessings')
    expect(sent).toEqual([
      [{ name: 'John Doe', nickname: 'Johnny', followersCount: 0, childrenCount: 0, party: 'groom', attendance: 'attending', locale: 'en' }],
    ])
  })

  test('declining hides party and guest steppers and sends zero counts', async ({ page }) => {
    const { sent } = await answerRsvp(page, ['saved'])
    await fillNames(page, 'Jane', 'J')
    await incBtn(page, r.followersLabel).click()
    await incBtn(page, r.childrenLabel).click()
    await page.getByRole('button', { name: r.bridePartyOption }).click()
    await page.getByRole('button', { name: r.declineOption }).click()

    await expect(page.locator('#followersCount')).toHaveCount(0)
    await expect(page.locator('#childrenCount')).toHaveCount(0)
    await expect(page.getByRole('button', { name: r.bridePartyOption })).toHaveCount(0)

    await page.getByRole('button', { name: r.submitButton }).click()

    await expect(page.getByRole('heading', { level: 2, name: 'Thank You, J!' })).toBeVisible()
    await expect(page.getByRole('button', { name: en.countdown.addToCalendar })).toHaveCount(0)
    expect(sent).toEqual([
      [expect.objectContaining({ party: 'bride', attendance: 'declined', followersCount: 0, childrenCount: 0 })],
    ])
  })

  test('the guest language is sent along', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('pj_wedding_locale', 'th'))
    const { sent } = await answerRsvp(page, ['saved'])
    await page.goto('/register')
    await page.locator('#name').fill('สมชาย ใจดี')
    await page.locator('#nickname').fill('ชาย')
    await page.locator('button[type="submit"]').click()

    await expect(page.getByRole('heading', { level: 2 })).toBeVisible()
    expect(sent).toEqual([[expect.objectContaining({ name: 'สมชาย ใจดี', locale: 'th' })]])
  })

  test('while sending, the button says so and cannot be pressed again', async ({ page }) => {
    const { sent, release } = await answerRsvp(page, ['slow-saved'])
    await fillNames(page, 'John Doe', 'Johnny')
    await page.getByRole('button', { name: r.submitButton }).click()

    const sending = page.getByRole('button', { name: r.sending })
    await expect(sending).toBeDisabled()
    await sending.click({ force: true })
    release()

    await expect(page.getByRole('heading', { level: 2, name: 'Thank You, Johnny!' })).toBeVisible()
    expect(sent).toHaveLength(1)
  })

  test('a refused save shows an error, keeps the answers, and can be retried', async ({ page }) => {
    const { sent } = await answerRsvp(page, ['refused', 'saved'])
    await fillNames(page, 'John Doe', 'Johnny')
    await page.getByRole('button', { name: r.submitButton }).click()

    await expect(page.getByRole('main').getByRole('alert')).toHaveText(r.submitError)
    await expect(page.getByText(r.submittedMessage)).toHaveCount(0)
    await expect(field(page, r.nameLabel)).toHaveValue('John Doe')

    await page.getByRole('button', { name: r.submitButton }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'Thank You, Johnny!' })).toBeVisible()
    expect(sent).toHaveLength(2)
  })

  test('a dropped connection shows the same error', async ({ page }) => {
    await answerRsvp(page, ['network-error'])
    await fillNames(page, 'John Doe', 'Johnny')
    await page.getByRole('button', { name: r.submitButton }).click()

    await expect(page.getByRole('main').getByRole('alert')).toHaveText(r.submitError)
    await expect(page.getByRole('button', { name: r.submitButton })).toBeEnabled()
  })

  test(`additional guests stepper stays between 0 and ${MAX_FOLLOWERS}`, async ({ page }) => {
    const dec = decBtn(page, r.followersLabel)
    const inc = incBtn(page, r.followersLabel)
    await expect(dec).toBeDisabled()
    await inc.click()
    await expect(page.locator('#followersCount')).toHaveText('1')
    await dec.click()
    await expect(page.locator('#followersCount')).toHaveText('0')
    for (let i = 0; i < MAX_FOLLOWERS; i++) await inc.click()
    await expect(page.locator('#followersCount')).toHaveText(String(MAX_FOLLOWERS))
    await expect(inc).toBeDisabled()
  })

  test(`children stepper stays between 0 and ${MAX_CHILDREN}`, async ({ page }) => {
    const dec = decBtn(page, r.childrenLabel)
    const inc = incBtn(page, r.childrenLabel)
    await expect(dec).toBeDisabled()
    for (let i = 0; i < MAX_CHILDREN; i++) await inc.click()
    await expect(page.locator('#childrenCount')).toHaveText(String(MAX_CHILDREN))
    await expect(inc).toBeDisabled()
  })

  test('the number of children is sent along', async ({ page }) => {
    const { sent } = await answerRsvp(page, ['saved'])
    await fillNames(page, 'John Doe', 'Johnny')
    await incBtn(page, r.childrenLabel).click()
    await incBtn(page, r.childrenLabel).click()
    await page.getByRole('button', { name: r.submitButton }).click()

    await expect(page.getByRole('heading', { level: 2, name: 'Thank You, Johnny!' })).toBeVisible()
    expect(sent).toEqual([[expect.objectContaining({ childrenCount: 2 })]])
  })

  test('edit response returns to the form with values kept', async ({ page }) => {
    await answerRsvp(page, ['saved'])
    await fillNames(page, 'John Doe', 'Johnny')
    await incBtn(page, r.followersLabel).click()
    await incBtn(page, r.followersLabel).click()
    await incBtn(page, r.followersLabel).click()
    await incBtn(page, r.childrenLabel).click()
    await incBtn(page, r.childrenLabel).click()
    await page.getByRole('button', { name: r.submitButton }).click()
    await page.getByRole('button', { name: r.editResponse }).click()
    await expect(field(page, r.nameLabel)).toHaveValue('John Doe')
    await expect(page.locator('#followersCount')).toHaveText('3')
    await expect(page.locator('#childrenCount')).toHaveText('2')
  })

  test('prefills guest name from invite cookie', async ({ page }) => {
    const secret = readInviteSecret()
    test.skip(!secret, 'INVITE_TOKEN_SECRET is not set')
    const token = await signInviteToken({ guestName: 'Khun Somchai', locale: 'en', elder: false }, secret!)
    await page.goto(`/?invite=${encodeURIComponent(token)}`)
    await page.goto('/register')
    await expect(field(page, r.nameLabel)).toHaveValue('Khun Somchai')
  })
})
