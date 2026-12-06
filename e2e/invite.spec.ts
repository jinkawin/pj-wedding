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

  test('admin makes a link that greets the guest by name', async ({ page, context, errors }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/admin')
    await expect(page).toHaveTitle('Admin — Invite links')
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)

    await page.getByLabel('Password').fill(process.env.ADMIN_PASSWORD ?? '')
    await page.getByLabel('Guest name').fill('  Khun Malee  ')
    await page.getByRole('button', { name: 'Generate link' }).click()

    const newest = page.getByRole('group', { name: 'Newest link' })
    await expect(newest.getByText('Link for Khun Malee')).toBeVisible()
    await expect(page.getByLabel('Guest name')).toHaveValue('')
    await expect(page.getByLabel('Guest name')).toBeFocused()

    const url = await newest.getByRole('link', { name: 'Open' }).getAttribute('href')
    expect(url).toMatch(/^http:\/\/localhost:3000\/\?invite=/)
    await newest.getByRole('button', { name: 'Copy' }).click()
    await expect(newest.getByRole('button', { name: 'Copied' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url)

    await page.getByLabel('Guest name').fill('Khun Napat')
    await page.getByRole('button', { name: 'Generate link' }).click()
    await expect(newest.getByText('Link for Khun Napat')).toBeVisible()
    await expect(page.getByText('Earlier this session')).toBeVisible()
    await expect(page.getByRole('listitem').getByText('Khun Malee', { exact: true })).toBeVisible()

    await page.goto(url!)
    await openEnvelope(page)
    await expect(page.getByText('Dear Khun Malee', { exact: true })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('admin explains a wrong password', async ({ page, errors }) => {
    await page.goto('/admin')
    await page.getByLabel('Password').fill('not the password')
    await page.getByLabel('Guest name').fill('Khun Malee')
    await page.getByRole('button', { name: 'Generate link' }).click()
    await expect(page.getByText('That password is not right. Check it and try again.')).toHaveRole('alert')
    await expect(page.getByRole('group', { name: 'Newest link' })).toHaveCount(0)
    expect(errors).toEqual([])
  })
})
