import path from 'node:path'
import { loadEnvConfig } from '@next/env'
import type { Page } from '@playwright/test'
import { SignJWT } from 'jose'
import { test, expect } from './fixtures'
import { LOCALES } from './routes'
import { readInviteSecret, signInviteToken, type Guest } from '../src/libs/inviteToken'
import type { Locale } from '../src/locale/locales'
import en from '../src/locale/en/translations.json'
import th from '../src/locale/th/translations.json'
import lo from '../src/locale/lo/translations.json'

// The same env files `next dev` reads, so tokens signed here verify on the server.
loadEnvConfig(path.resolve(__dirname, '..'), true)

const STORAGE_KEY = 'pj_wedding_locale'

const inviteSecret = () => {
  const secret = readInviteSecret()
  if (!secret) throw new Error('Set INVITE_TOKEN_SECRET (32+ characters) in .env.local to run the invite tests')

  return secret
}

const signForTest = (guestName: string, locale: Locale = 'en', elder = false) =>
  signInviteToken({ guestName, locale, elder }, inviteSecret())

/** A link made before links carried a language: the token holds only the name. */
const signWithoutLanguage = (guestName: string) =>
  new SignJWT({ name: guestName }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().sign(inviteSecret())

const inviteUrl = (token: string) => `/?invite=${encodeURIComponent(token)}`

const dear = (dictionary: typeof en, guestName: string) => dictionary.invitation.dear.replace('{{name}}', guestName)

/** Breaks the seal and waits for the card; the seal and the card's button are both labelled in the card's language. */
const openEnvelope = async (page: Page, dictionary: typeof en = en) => {
  await page.getByRole('button', { name: dictionary.invitation.openAria }).click()
  await expect(page.getByRole('button', { name: dictionary.invitation.enterWebsite })).toBeVisible({ timeout: 10_000 })
}

/** Makes every page load in this test start with a language saved from an earlier visit. */
const saveLanguageBeforeLoad = (page: Page, locale: Locale) =>
  page.addInitScript(([key, value]) => localStorage.setItem(key, value), [STORAGE_KEY, locale])

// The form below only ever gets this password in tests that answer the admin actions themselves.
const WRONG_PASSWORD = 'not the admin password'

type Invite = Guest & { token: string }

const nameFields = (page: Page) => page.getByRole('textbox', { name: /^Guest name \d+$/ })
const guestNameField = (page: Page, row: number) => page.getByRole('textbox', { name: `Guest name ${row}`, exact: true })
const languageField = (page: Page, row: number) => page.getByRole('combobox', { name: `Language for guest ${row}`, exact: true })
const elderField = (page: Page, row: number) => page.getByRole('checkbox', { name: `Elder-friendly for guest ${row}`, exact: true })

/** Types each name in its own row, adding rows as it goes, and picks each language and elder choice that is given. */
async function typeGuests(page: Page, guests: { name: string; language?: string; elder?: boolean }[]) {
  for (const [index, { name, language, elder }] of guests.entries()) {
    if (index > 0) {
      await page.getByRole('button', { name: 'Add another name' }).click()
      await expect(guestNameField(page, index + 1)).toBeFocused()
    }
    await guestNameField(page, index + 1).fill(name)
    if (language) await languageField(page, index + 1).selectOption({ label: language })
    if (elder) await elderField(page, index + 1).check()
  }
}

const menuLabel = (locale: Locale) => LOCALES.find(({ code }) => code === locale)!.label

const typeInvites = (page: Page, guests: Guest[]) =>
  typeGuests(page, guests.map(({ guestName, locale, elder }) => ({ name: guestName, language: menuLabel(locale), elder })))

const signInvites = (guests: Guest[]) =>
  Promise.all(guests.map(async (guest): Promise<Invite> => ({ ...guest, token: await signForTest(guest.guestName, guest.locale) })))

const toLink = ({ guestName, locale, elder, token }: Invite) => ({
  guestName,
  locale,
  elder,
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
    await page.goto(inviteUrl(await signForTest('Khun Somchai Jaidee')))
    await openEnvelope(page)
    await expect(page.getByText('Dear Khun Somchai Jaidee', { exact: true })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('a tampered token shows the plain card', async ({ page, errors }) => {
    const [header, , signature] = (await signForTest('Khun Somchai')).split('.')
    const forgedPayload = Buffer.from(JSON.stringify({ name: 'Mallory', lang: 'en', iat: 1 })).toString('base64url')
    await page.goto(`/?invite=${[header, forgedPayload, signature].join('.')}`)
    await openEnvelope(page)
    await expect(page.getByText(/Dear|Mallory|Somchai/)).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('a Lao invite shows the card in Lao, with the guest name', async ({ page, errors }) => {
    await page.goto(inviteUrl(await signForTest('Khun Noy Phommachanh', 'lo')))
    await openEnvelope(page, lo)
    await expect(page.getByText(dear(lo, 'Khun Noy Phommachanh'), { exact: true })).toBeVisible()
    await expect(page.getByText(lo.invitation.together)).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'lo')
    expect(errors).toEqual([])
  })

  test('the invite language wins over a language saved on an earlier visit, with no flash of the old one', async ({
    page,
    errors,
  }) => {
    await saveLanguageBeforeLoad(page, 'th')
    // Every frame, note the language of the seal while the envelope is shut, and of the card's button once it opens.
    await page.addInitScript(() => {
      const sealLabels = new Set<string>()
      const labels = new Set<string>()
      Object.assign(window, { openCardLabels: labels, sealLabels })
      const note = () => {
        const seal = document.querySelector('[data-phase="sealed"] > button[aria-label]')
        if (seal) sealLabels.add(seal.getAttribute('aria-label') ?? '')
        const button = document.querySelector(
          '[data-phase]:not([data-phase="sealed"]) [data-testid="invitation-card"] button[aria-label]',
        )
        if (button) labels.add(button.getAttribute('aria-label') ?? '')
        requestAnimationFrame(note)
      }
      requestAnimationFrame(note)
    })
    await page.goto(inviteUrl(await signForTest('Khun Noy', 'lo')))
    await openEnvelope(page, lo)

    await expect(page.getByText(dear(lo, 'Khun Noy'), { exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'lo')
    expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe('lo')
    const seen = await page.evaluate(() => {
      const { openCardLabels, sealLabels } = window as unknown as Record<'openCardLabels' | 'sealLabels', Set<string>>

      return { card: [...openCardLabels], seal: [...sealLabels] }
    })
    expect(seen).toEqual({ seal: [lo.invitation.openAria], card: [lo.invitation.enterWebsite] })
    expect(errors).toEqual([])
  })

  test('a link made before links carried a language shows English, even for a guest who saved Thai', async ({
    page,
    errors,
  }) => {
    await saveLanguageBeforeLoad(page, 'th')
    await page.goto(inviteUrl(await signWithoutLanguage('Khun Somchai')))
    await openEnvelope(page, en)
    await expect(page.getByText('Dear Khun Somchai', { exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    expect(errors).toEqual([])
  })

  test('without a token, a guest who saved Thai still sees Thai', async ({ page, errors }) => {
    await saveLanguageBeforeLoad(page, 'th')
    await page.goto('/')
    await openEnvelope(page, th)
    await expect(page.getByText(th.invitation.together)).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'th')
    expect(errors).toEqual([])
  })

  test('after Enter Website from a Lao invite, the rest of the site is in Lao', async ({ page, errors }) => {
    await page.goto(inviteUrl(await signForTest('Khun Noy', 'lo')))
    await openEnvelope(page, lo)
    await page.getByRole('button', { name: lo.invitation.enterWebsite }).click()

    await expect(page).toHaveURL(/\/overview$/)
    await expect(page.getByText(lo.overview.noAlcohol)).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'lo')
    await expect(page.getByRole('banner').getByRole('button', { name: /LO/ })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('the overview greets the guest after Enter Website, and again on coming back from another page', async ({
    page,
    errors,
  }) => {
    await page.goto(inviteUrl(await signForTest('Khun Somchai Jaidee')))
    await openEnvelope(page)
    await page.getByRole('button', { name: en.invitation.enterWebsite }).click()
    await expect(page).toHaveURL(/\/overview$/)
    await expect(page.getByText('Dear Khun Somchai Jaidee', { exact: true })).toBeVisible()

    await page.getByRole('link', { name: en.overview.registerNow }).click()
    await expect(page).toHaveURL(/\/register$/)
    // Enter, not a click: on phones the dev server's badge sits over the Home tab.
    await page.getByRole('link', { name: en.nav.home }).filter({ visible: true }).press('Enter')
    await expect(page).toHaveURL(/\/overview$/)
    await expect(page.getByText('Dear Khun Somchai Jaidee', { exact: true })).toBeVisible()

    await page.goto('/location')
    await page.goBack()
    await expect(page.getByText('Dear Khun Somchai Jaidee', { exact: true })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('without an invite the overview greets nobody', async ({ page, errors }) => {
    await page.goto('/overview')
    await expect(page.getByRole('heading', { level: 1, name: en.overview.title })).toBeVisible()
    await expect(page.getByText(/^Dear /)).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('a returning guest on the plain address is greeted on the card, in the language they use now', async ({
    page,
    errors,
  }) => {
    await page.goto(inviteUrl(await signForTest('Khun Noy', 'lo')))
    await expect(page.locator('html')).toHaveAttribute('lang', 'lo')
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [STORAGE_KEY, 'th'])

    await page.goto('/')
    await openEnvelope(page, th)
    await expect(page.getByText(dear(th, 'Khun Noy'), { exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'th')
    expect(errors).toEqual([])
  })

  test('a newer invite link replaces the guest kept from an earlier one', async ({ page, errors }) => {
    await page.goto(inviteUrl(await signForTest('Khun Malee')))
    await page.goto(inviteUrl(await signForTest('Khun Napat')))
    await page.goto('/overview')
    await expect(page.getByText('Dear Khun Napat', { exact: true })).toBeVisible()
    await expect(page.getByText(/Malee/)).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('a broken invite link keeps the guest already kept', async ({ page, errors }) => {
    await page.goto(inviteUrl(await signForTest('Khun Malee')))
    await page.goto(`${inviteUrl(await signForTest('Mallory'))}x`)
    await page.goto('/overview')
    await expect(page.getByText('Dear Khun Malee', { exact: true })).toBeVisible()
    await expect(page.getByText(/Mallory/)).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('an invite cookie forged by hand greets nobody', async ({ page, context, errors }) => {
    const [header, , signature] = (await signForTest('Khun Somchai')).split('.')
    const forgedPayload = Buffer.from(JSON.stringify({ name: 'Mallory', lang: 'en', iat: 1 })).toString('base64url')
    await context.addCookies([
      { name: 'pj_wedding_invite', value: [header, forgedPayload, signature].join('.'), url: 'http://localhost:3000' },
    ])
    await page.goto('/overview')
    await expect(page.getByRole('heading', { level: 1, name: en.overview.title })).toBeVisible()
    await expect(page.getByText(/Dear|Mallory|Somchai/)).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('an elder-friendly link opens the whole site in larger, plainer text from the first paint', async ({ page, errors }) => {
    const response = await page.goto(inviteUrl(await signForTest('Grandma Mali', 'en', true)))
    // On the server's very first answer, so the guest never sees the small-text site first.
    expect(await response!.text()).toMatch(/<html[^>]* data-elder=""/)
    await expect(page.locator('html')).toHaveCSS('font-size', '20px')
    await openEnvelope(page)
    await page.getByRole('button', { name: en.invitation.enterWebsite }).click()
    await expect(page).toHaveURL(/\/overview$/)
    await expect(page.getByText('Dear Grandma Mali', { exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-elder', '')
    await expect(page.getByText(en.overview.description)).toHaveCSS('font-family', /Google Sans/)

    await page.goto('/location')
    await expect(page.locator('html')).toHaveAttribute('data-elder', '')
    expect(errors).toEqual([])
  })

  test('other links keep the site as it is, and a newer one turns elder-friendly off', async ({ page, errors }) => {
    await page.goto(inviteUrl(await signForTest('Khun Napat')))
    await expect(page.locator('html')).not.toHaveAttribute('data-elder')
    await expect(page.locator('html')).toHaveCSS('font-size', '16px')

    await page.goto(inviteUrl(await signForTest('Grandma Mali', 'en', true)))
    await expect(page.locator('html')).toHaveAttribute('data-elder', '')
    await page.goto(inviteUrl(await signForTest('Khun Napat')))
    await page.goto('/overview')
    await expect(page.locator('html')).not.toHaveAttribute('data-elder')
    expect(errors).toEqual([])
  })

  const SMALL_PHONES = [
    { width: 375, height: 667 },
    { width: 360, height: 640 },
  ]
  const LONG_NAME = 'Khun Somchai Jaidee and Family of Bangkok'

  for (const viewport of SMALL_PHONES) {
    for (const [guestName, elder] of [[null, false], [LONG_NAME, false], [LONG_NAME, true]] as const) {
      const who = guestName ? `with a long name${elder ? ', elder-friendly' : ''}` : 'without a name'
      test(`the whole card fits a ${viewport.width}x${viewport.height} phone ${who}`, async ({ page, errors }) => {
        await page.setViewportSize(viewport)
        await page.goto(guestName ? inviteUrl(await signForTest(guestName, 'en', elder)) : '/')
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
    await typeGuests(page, [
      { name: '  Khun Malee  ' },
      { name: 'คุณสมหญิง ใจดี', language: 'ไทย', elder: true },
      { name: 'Khun Napat', language: 'ລາວ' },
    ])
    await page.getByRole('button', { name: 'Generate links' }).click()

    await expect(page.getByRole('main').getByRole('status')).toHaveText('Made 3 links.')
    const newest = page.getByRole('group', { name: 'Newest links' })
    await expect(newest.getByRole('listitem')).toHaveCount(3)
    for (const [index, [name, language]] of [
      ['Khun Malee', 'English'],
      ['คุณสมหญิง ใจดี', 'Thai'],
      ['Khun Napat', 'Lao'],
    ].entries()) {
      const item = newest.getByRole('listitem').nth(index)
      await expect(item.getByText(name, { exact: true })).toBeVisible()
      await expect(item.getByText(language, { exact: true })).toBeVisible()
    }
    await expect(newest.getByText('Elder-friendly', { exact: true })).toHaveCount(1)
    await expect(newest.getByRole('listitem').nth(1).getByText('Elder-friendly', { exact: true })).toBeVisible()
    await expect(elderField(page, 1)).not.toBeChecked()
    await expect(nameFields(page)).toHaveCount(1)
    await expect(guestNameField(page, 1)).toHaveValue('')
    await expect(guestNameField(page, 1)).toBeFocused()
    await expect(languageField(page, 1)).toHaveValue('en')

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
    await openEnvelope(page, th)
    await expect(page.getByText(dear(th, 'คุณสมหญิง ใจดี'), { exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'th')
    await expect(page.locator('html')).toHaveAttribute('data-elder', '')
    expect(errors).toEqual([])
  })

  test('admin adds and removes guest name rows', async ({ page, errors }) => {
    await page.goto('/admin')
    await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(0)

    await expect(languageField(page, 1)).toHaveValue('en')
    await typeGuests(page, [{ name: 'Khun Malee', language: 'ລາວ' }, { name: 'Typo' }, { name: 'Khun Napat', language: 'ไทย' }])
    // A new row starts in the language of the row above, which suits a family typed together.
    await expect(languageField(page, 2)).toHaveValue('lo')
    await page.getByRole('button', { name: 'Add another name' }).click()
    await expect(page.getByRole('button', { name: 'Remove this row' })).toBeVisible()
    await expect(languageField(page, 4)).toHaveValue('th')

    await page.getByRole('button', { name: 'Remove Typo' }).click()
    await expect(nameFields(page)).toHaveCount(3)
    await expect(guestNameField(page, 1)).toHaveValue('Khun Malee')
    await expect(guestNameField(page, 2)).toHaveValue('Khun Napat')
    await expect(languageField(page, 2)).toHaveValue('th')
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
    const firstBatch = await signInvites([
      { guestName: 'Khun Malee', locale: 'en', elder: false },
      { guestName: 'คุณสมหญิง ใจดี', locale: 'th', elder: true },
      { guestName: 'Khun Napat', locale: 'lo', elder: false },
    ])
    const secondBatch = await signInvites([{ guestName: 'Khun Dao', locale: 'hi', elder: true }])
    const sent = await answerAdminActions(page, {
      generate: [firstBatch, secondBatch],
      save: ['{"ok":true,"saved":3}', '{"ok":true,"saved":1}'],
    })
    await page.goto('/admin')
    await page.getByLabel('Password').fill(WRONG_PASSWORD)
    await typeInvites(page, firstBatch)
    await page.getByRole('button', { name: 'Generate links' }).click()
    await expect(page.getByRole('group', { name: 'Newest links' }).getByRole('listitem')).toHaveCount(3)
    expect(sent.generate).toEqual([
      { password: WRONG_PASSWORD, guests: firstBatch.map(({ guestName, locale, elder }) => ({ guestName, locale, elder })) },
    ])
    await expect(page.getByText('Saved', { exact: true })).toHaveCount(0)

    await page.getByRole('button', { name: 'Save to Google Sheet' }).click()

    await expect(page.getByRole('main').getByRole('status')).toHaveText('Saved 3 links to the Invite links tab.')
    await expect(page.getByText('Saved', { exact: true })).toHaveCount(3)
    await expect(page.getByRole('button', { name: 'Save to Google Sheet' })).toBeDisabled()
    expect(sent.save).toEqual([{ password: WRONG_PASSWORD, links: firstBatch.map(toLink) }])

    await typeInvites(page, secondBatch)
    await page.getByRole('button', { name: 'Generate links' }).click()
    await page.getByRole('button', { name: 'Save to Google Sheet' }).click()
    await expect(page.getByRole('main').getByRole('status')).toHaveText('Saved 1 link to the Invite links tab.')
    await expect(page.getByText('Saved', { exact: true })).toHaveCount(4)
    expect(sent.save[1]).toEqual({ password: WRONG_PASSWORD, links: secondBatch.map(toLink) })
    expect(errors).toEqual([])
  })

  test('admin says when the Google Sheet script is out of date', async ({ page, errors }) => {
    const invites = await signInvites([
      { guestName: 'Khun Malee', locale: 'en', elder: false },
      { guestName: 'Khun Napat', locale: 'en', elder: false },
      { guestName: 'Khun Dao', locale: 'en', elder: false },
    ])
    const sent = await answerAdminActions(page, {
      generate: [invites],
      save: ['{"ok":false,"reason":"outdated-script"}'],
    })
    await page.goto('/admin')
    await page.getByLabel('Password').fill(WRONG_PASSWORD)
    await typeInvites(page, invites)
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
