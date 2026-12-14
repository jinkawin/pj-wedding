import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import en from '../src/locale/en/translations.json'
import { MAX_CHILDREN, MAX_FOLLOWERS } from '../src/app/register/usecase'

const r = en.register

type Outcome = 'saved' | 'refused' | 'network-error' | 'slow-saved'

/**
 * Answers the RSVP server action from the test, so no test can ever write to a real sheet.
 * The request is forwarded with an invalid RSVP, which the server rejects before contacting any
 * sheet; its real answer is then rewritten to the outcome we want. Returns what the form sent,
 * and for 'slow-saved' a function that lets the answer through.
 */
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

async function fillNames(page: Page, name: string, nickname: string) {
  await field(page, r.nameLabel).fill(name)
  await field(page, r.nicknameLabel).fill(nickname)
}

test.describe('register', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/register')
  })

  test('shows the form with defaults', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: r.title })).toBeVisible()
    await expect(field(page, r.followersLabel)).toHaveValue('0')
    await expect(field(page, r.childrenLabel)).toHaveValue('0')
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

  test('a saved response shows the thank-you and sends every answer', async ({ page }) => {
    const { sent } = await answerRsvp(page, ['saved'])
    await fillNames(page, 'John Doe', 'Johnny')
    await page.getByRole('button', { name: r.submitButton }).click()

    await expect(page.getByRole('heading', { level: 2, name: 'Thank You, Johnny!' })).toBeVisible()
    await expect(page.getByText(r.submittedMessage)).toBeVisible()
    expect(sent).toEqual([
      [{ name: 'John Doe', nickname: 'Johnny', followersCount: 0, childrenCount: 0, party: 'groom', attendance: 'attending', locale: 'en' }],
    ])
  })

  test('a declining bride-side guest is sent as such', async ({ page }) => {
    const { sent } = await answerRsvp(page, ['saved'])
    await fillNames(page, 'Jane', 'J')
    await page.getByRole('button', { name: r.declineOption }).click()
    await page.getByRole('button', { name: r.bridePartyOption }).click()
    await page.getByRole('button', { name: r.submitButton }).click()

    await expect(page.getByRole('heading', { level: 2, name: 'Thank You, J!' })).toBeVisible()
    expect(sent).toEqual([[expect.objectContaining({ party: 'bride', attendance: 'declined' })]])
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

  test(`followers count stays between 0 and ${MAX_FOLLOWERS}`, async ({ page }) => {
    const followers = field(page, r.followersLabel)
    await followers.fill('-3')
    await expect(followers).toHaveValue('0')
    await followers.fill('5')
    await expect(followers).toHaveValue('5')
    await followers.fill(String(MAX_FOLLOWERS + 5))
    await expect(followers).toHaveValue(String(MAX_FOLLOWERS))
  })

  test(`children count stays between 0 and ${MAX_CHILDREN}`, async ({ page }) => {
    const children = field(page, r.childrenLabel)
    await children.fill('-3')
    await expect(children).toHaveValue('0')
    await children.fill('2')
    await expect(children).toHaveValue('2')
    await children.fill(String(MAX_CHILDREN + 5))
    await expect(children).toHaveValue(String(MAX_CHILDREN))
  })

  for (const label of [r.followersLabel, r.childrenLabel]) {
    test(`typing after the 0 in "${label}" shows no leading zero`, async ({ page }) => {
      const count = field(page, label)
      await count.click()
      await count.pressSequentially('5')
      await expect(count).toHaveValue('5')
      await count.press('Backspace')
      await expect(count).toHaveValue('0')
      await count.pressSequentially('10')
      await expect(count).toHaveValue('10')
    })

    test(`tapping before the number in "${label}" and typing replaces it`, async ({ page }) => {
      const count = field(page, label)
      await count.click({ position: { x: 5, y: 25 } })
      await page.keyboard.type('5')
      await expect(count).toHaveValue('5')
    })
  }

  test('the number of children is sent along', async ({ page }) => {
    const { sent } = await answerRsvp(page, ['saved'])
    await fillNames(page, 'John Doe', 'Johnny')
    await field(page, r.childrenLabel).fill('2')
    await page.getByRole('button', { name: r.submitButton }).click()

    await expect(page.getByRole('heading', { level: 2, name: 'Thank You, Johnny!' })).toBeVisible()
    expect(sent).toEqual([[expect.objectContaining({ childrenCount: 2 })]])
  })

  test('edit response returns to the form with values kept', async ({ page }) => {
    await answerRsvp(page, ['saved'])
    await fillNames(page, 'John Doe', 'Johnny')
    await field(page, r.followersLabel).fill('3')
    await field(page, r.childrenLabel).fill('2')
    await page.getByRole('button', { name: r.submitButton }).click()
    await page.getByRole('button', { name: r.editResponse }).click()
    await expect(field(page, r.nameLabel)).toHaveValue('John Doe')
    await expect(field(page, r.followersLabel)).toHaveValue('3')
    await expect(field(page, r.childrenLabel)).toHaveValue('2')
  })
})
