import path from 'node:path'
import { loadEnvConfig } from '@next/env'
import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import { readInviteSecret, signInviteToken } from '../src/libs/inviteToken'

// The same env files `next dev` reads, so tokens signed here verify on the server.
loadEnvConfig(path.resolve(__dirname, '..'), true)

const signForTest = (guestName: string) => {
  const secret = readInviteSecret()
  if (!secret) throw new Error('Set INVITE_TOKEN_SECRET (32+ characters) in .env.local to run the invite tests')

  return signInviteToken(guestName, secret)
}

const openEnvelope = async (page: Page) => {
  await page.getByRole('button', { name: 'Open the wedding invitation' }).click()
  await expect(page.getByRole('button', { name: 'Enter Website' })).toBeVisible({ timeout: 10_000 })
}

// The form below only ever gets this password in tests that answer the admin actions themselves.
const WRONG_PASSWORD = 'not the admin password'

type Invite = { guestName: string; token: string }

const nameFields = (page: Page) => page.getByRole('textbox', { name: /^Guest name \d+$/ })
const guestNameField = (page: Page, row: number) => page.getByRole('textbox', { name: `Guest name ${row}`, exact: true })

/** Types each name in its own row, adding rows as it goes. */
async function typeGuestNames(page: Page, names: string[]) {
  for (const [index, name] of names.entries()) {
    if (index > 0) {
      await page.getByRole('button', { name: 'Add another name' }).click()
      await expect(guestNameField(page, index + 1)).toBeFocused()
    }
    await guestNameField(page, index + 1).fill(name)
  }
}

const signInvites = (names: string[]) =>
  Promise.all(names.map(async (guestName): Promise<Invite> => ({ guestName, token: await signForTest(guestName) })))

const toLink = ({ guestName, token }: Invite) => ({
  guestName,
  url: `http://localhost:3000/?invite=${encodeURIComponent(token)}`,
})

/**
 * Answers the admin server actions from the test, so no test can ever write to the real sheet.
 * The form only knows WRONG_PASSWORD, so the server refuses every request before it signs a link
 * or contacts the sheet; that refusal is then rewritten to the next scripted answer. Generate
 * answers with the given invites; Save answers with the given JSON. Returns what the form sent.
 */
async function answerAdminActions(page: Page, answers: { generate: Invite[][]; save: string[] }) {
  const sent: { generate: unknown[]; save: unknown[] } = { generate: [], save: [] }
  const refused = '{"ok":false,"reason":"unauthorized"}'

  await page.route('**/admin', async (route) => {
    const request = route.request()
    if (request.method() !== 'POST' || !request.headers()['next-action']) return route.continue()

    const [args] = JSON.parse(request.postData() ?? '[]')
    if (args?.password !== WRONG_PASSWORD) {
      await route.abort()
      throw new Error('An admin action left the page without the wrong test password; it was stopped')
    }
    const kind = 'links' in args ? 'save' : 'generate'
    sent[kind].push(args)
    const answer =
      kind === 'save'
        ? answers.save[sent.save.length - 1]
        : JSON.stringify({ ok: true, invites: answers.generate[sent.generate.length - 1] })

    const response = await route.fetch()
    const body = await response.text()
    expect(body, 'the server should refuse the wrong password').toContain(refused)
    await route.fulfill({ response, body: body.replace(refused, answer) })
  })

  return sent
}

test.describe('guest invite links', () => {
  test('without a token the card greets nobody by name', async ({ page, errors }) => {
    await page.goto('/')
    await openEnvelope(page)
    await expect(page.getByText(/^Dear /)).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('a signed token shows the guest name on the card', async ({ page, errors }) => {
    const token = await signForTest('Khun Somchai Jaidee')
    await page.goto(`/?invite=${encodeURIComponent(token)}`)
    await openEnvelope(page)
    await expect(page.getByText('Dear Khun Somchai Jaidee', { exact: true })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('a tampered token shows the plain card', async ({ page, errors }) => {
    const [header, , signature] = (await signForTest('Khun Somchai')).split('.')
    const forgedPayload = Buffer.from(JSON.stringify({ name: 'Mallory', iat: 1 })).toString('base64url')
    await page.goto(`/?invite=${[header, forgedPayload, signature].join('.')}`)
    await openEnvelope(page)
    await expect(page.getByText(/Dear|Mallory|Somchai/)).toHaveCount(0)
    expect(errors).toEqual([])
  })

  const SMALL_PHONES = [
    { width: 375, height: 667 },
    { width: 360, height: 640 },
  ]
  const LONG_NAME = 'Khun Somchai Jaidee and Family of Bangkok'

  for (const viewport of SMALL_PHONES) {
    for (const guestName of [null, LONG_NAME]) {
      test(`the whole card fits a ${viewport.width}x${viewport.height} phone ${guestName ? 'with a long name' : 'without a name'}`, async ({ page, errors }) => {
        await page.setViewportSize(viewport)
        await page.goto(guestName ? `/?invite=${encodeURIComponent(await signForTest(guestName))}` : '/')
        await openEnvelope(page)
        if (guestName) await expect(page.getByText(`Dear ${guestName}`, { exact: true })).toBeVisible()
        // The footer fades in last, after the card has finished rising, so the layout is final once it is opaque.
        await expect(page.getByText('We look forward to celebrating with you')).toHaveCSS('opacity', '1')

        const language = await page.getByRole('button', { name: /EN/ }).boundingBox()
        const enter = await page.getByRole('button', { name: 'Enter Website' }).boundingBox()
        expect(language!.y).toBeGreaterThanOrEqual(0)
        expect(enter!.y + enter!.height).toBeLessThanOrEqual(viewport.height)
        expect(errors).toEqual([])
      })
    }
  }

  test('admin makes links for several guests at once', async ({ page, context, errors }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/admin')
    await expect(page).toHaveTitle('Admin — Invite links')
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)

    await page.getByLabel('Password').fill(process.env.ADMIN_PASSWORD ?? '')
    await typeGuestNames(page, ['  Khun Malee  ', 'คุณสมหญิง ใจดี', 'Khun Napat'])
    await page.getByRole('button', { name: 'Generate links' }).click()

    await expect(page.getByRole('main').getByRole('status')).toHaveText('Made 3 links.')
    const newest = page.getByRole('group', { name: 'Newest links' })
    await expect(newest.getByRole('listitem')).toHaveCount(3)
    for (const [index, name] of ['Khun Malee', 'คุณสมหญิง ใจดี', 'Khun Napat'].entries()) {
      await expect(newest.getByRole('listitem').nth(index).getByText(name, { exact: true })).toBeVisible()
    }
    await expect(nameFields(page)).toHaveCount(1)
    await expect(guestNameField(page, 1)).toHaveValue('')
    await expect(guestNameField(page, 1)).toBeFocused()

    const thaiGuest = newest.getByRole('listitem').filter({ hasText: 'คุณสมหญิง ใจดี' })
    const url = await thaiGuest.getByRole('link', { name: 'Open' }).getAttribute('href')
    expect(url).toMatch(/^http:\/\/localhost:3000\/\?invite=/)
    await thaiGuest.getByRole('button', { name: 'Copy' }).click()
    await expect(thaiGuest.getByRole('button', { name: 'Copied' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url)

    await guestNameField(page, 1).fill('Khun Dao')
    await page.getByRole('button', { name: 'Generate links' }).click()
    await expect(page.getByRole('main').getByRole('status')).toHaveText('Made 1 link.')
    await expect(newest.getByRole('listitem')).toHaveCount(1)
    await expect(newest.getByText('Khun Dao', { exact: true })).toBeVisible()
    await expect(page.getByText('Earlier this session')).toBeVisible()
    await expect(page.getByRole('listitem').getByText('Khun Malee', { exact: true })).toBeVisible()

    await page.goto(url!)
    await openEnvelope(page)
    await expect(page.getByText('Dear คุณสมหญิง ใจดี', { exact: true })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('admin adds and removes guest name rows', async ({ page, errors }) => {
    await page.goto('/admin')
    await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(0)

    await typeGuestNames(page, ['Khun Malee', 'Typo', 'Khun Napat'])
    await page.getByRole('button', { name: 'Add another name' }).click()
    await expect(page.getByRole('button', { name: 'Remove this row' })).toBeVisible()

    await page.getByRole('button', { name: 'Remove Typo' }).click()
    await expect(nameFields(page)).toHaveCount(3)
    await expect(guestNameField(page, 1)).toHaveValue('Khun Malee')
    await expect(guestNameField(page, 2)).toHaveValue('Khun Napat')
    await expect(guestNameField(page, 2)).toBeFocused()

    await page.getByRole('button', { name: 'Remove this row' }).click()
    await page.getByRole('button', { name: 'Remove Khun Napat' }).click()
    await expect(nameFields(page)).toHaveCount(1)
    await expect(guestNameField(page, 1)).toHaveValue('Khun Malee')
    await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('admin asks for a name when every row is empty, without asking the server', async ({ page, errors }) => {
    const actionCalls: string[] = []
    page.on('request', (request) => {
      if (request.headers()['next-action']) actionCalls.push(request.url())
    })
    await page.goto('/admin')
    await page.getByLabel('Password').fill(WRONG_PASSWORD)
    await page.getByRole('button', { name: 'Add another name' }).click()
    await guestNameField(page, 2).fill('   ')
    await page.getByRole('button', { name: 'Generate links' }).click()

    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'Type at least one guest name (up to 100 characters each) and the password.',
    )
    await expect(guestNameField(page, 1)).toBeFocused()
    expect(actionCalls).toEqual([])
    expect(errors).toEqual([])
  })

  test('admin explains a wrong password', async ({ page, errors }) => {
    await page.goto('/admin')
    await page.getByLabel('Password').fill(WRONG_PASSWORD)
    await guestNameField(page, 1).fill('Khun Malee')
    await page.getByRole('button', { name: 'Generate links' }).click()
    await expect(page.getByText('That password is not right. Check it and try again.')).toHaveRole('alert')
    await expect(page.getByRole('group', { name: 'Newest links' })).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('admin saves the new links to the Google Sheet, and later only the unsaved ones', async ({ page, errors }) => {
    const firstBatch = await signInvites(['Khun Malee', 'คุณสมหญิง ใจดี', 'Khun Napat'])
    const secondBatch = await signInvites(['Khun Dao'])
    const sent = await answerAdminActions(page, {
      generate: [firstBatch, secondBatch],
      save: ['{"ok":true,"saved":3}', '{"ok":true,"saved":1}'],
    })
    await page.goto('/admin')
    await page.getByLabel('Password').fill(WRONG_PASSWORD)
    await typeGuestNames(page, firstBatch.map((invite) => invite.guestName))
    await page.getByRole('button', { name: 'Generate links' }).click()
    await expect(page.getByRole('group', { name: 'Newest links' }).getByRole('listitem')).toHaveCount(3)
    await expect(page.getByText('Saved', { exact: true })).toHaveCount(0)

    await page.getByRole('button', { name: 'Save to Google Sheet' }).click()

    await expect(page.getByRole('main').getByRole('status')).toHaveText('Saved 3 links to the Invite links tab.')
    await expect(page.getByText('Saved', { exact: true })).toHaveCount(3)
    await expect(page.getByRole('button', { name: 'Save to Google Sheet' })).toBeDisabled()
    expect(sent.save).toEqual([{ password: WRONG_PASSWORD, links: firstBatch.map(toLink) }])

    await guestNameField(page, 1).fill('Khun Dao')
    await page.getByRole('button', { name: 'Generate links' }).click()
    await page.getByRole('button', { name: 'Save to Google Sheet' }).click()
    await expect(page.getByRole('main').getByRole('status')).toHaveText('Saved 1 link to the Invite links tab.')
    await expect(page.getByText('Saved', { exact: true })).toHaveCount(4)
    expect(sent.save[1]).toEqual({ password: WRONG_PASSWORD, links: secondBatch.map(toLink) })
    expect(errors).toEqual([])
  })

  test('admin says when the Google Sheet script is out of date', async ({ page, errors }) => {
    const invites = await signInvites(['Khun Malee', 'Khun Napat', 'Khun Dao'])
    const sent = await answerAdminActions(page, {
      generate: [invites],
      save: ['{"ok":false,"reason":"outdated-script"}'],
    })
    await page.goto('/admin')
    await page.getByLabel('Password').fill(WRONG_PASSWORD)
    await typeGuestNames(page, invites.map((invite) => invite.guestName))
    await page.getByRole('button', { name: 'Generate links' }).click()
    await page.getByRole('button', { name: 'Save to Google Sheet' }).click()

    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      'The Google Sheet script is out of date. Paste the new Code.gs and deploy a new version (docs/rsvp-google-sheet), then try again.',
    )
    await expect(page.getByText('Saved', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Save to Google Sheet' })).toBeEnabled()
    expect(sent.save).toHaveLength(1)
    expect(errors).toEqual([])
  })
})
