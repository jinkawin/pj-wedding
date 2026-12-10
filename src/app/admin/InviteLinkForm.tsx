'use client'

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { createInviteTokens, makeGuestListLinks } from '@/app/admin/actions'
import { MAX_INVITES_PER_BATCH } from '@/app/admin/limits'
import type { FillLinksResult, InviteBatchResult } from '@/app/admin/usecase'
import { MAX_GUEST_NAME_LENGTH } from '@/libs/guestName'
import { DEFAULT_LOCALE, ENGLISH_LANGUAGE_NAMES, LOCALES, NATIVE_LANGUAGE_NAMES, type Locale } from '@/locale/locales'

type GenerateFailure = Extract<InviteBatchResult, { ok: false }>['reason'] | 'network'
type FillFailure = Extract<FillLinksResult, { ok: false }>['reason'] | 'network'

/** One request runs at a time, and the latest outcome is the only message shown. */
type Activity =
  | { kind: 'idle' }
  | { kind: 'generating' }
  | { kind: 'generated'; count: number }
  | { kind: 'generate-failed'; reason: GenerateFailure }
  | { kind: 'making' }
  | { kind: 'made'; made: number; missingTabs: string[] }
  | { kind: 'make-failed'; reason: FillFailure }

type NameRow = { id: number; name: string; locale: Locale; elder: boolean }
/** `id` grows in the order links were made; `batch` groups the links of one Generate press. */
type SessionLink = { id: number; batch: number; guestName: string; locale: Locale; elder: boolean; url: string }
type CopyFeedback = { id: number; copied: boolean }

const COPY_FEEDBACK_MS = 2000

const NETWORK_MESSAGE = 'Could not reach the server. Check the connection and try again.'
const PASSWORD_MESSAGE = 'That password is not right. Check it and try again.'

const GENERATE_FAILURES: Record<GenerateFailure, string> = {
  invalid: `Type at least one guest name (up to ${MAX_GUEST_NAME_LENGTH} characters each) and the password.`,
  unauthorized: PASSWORD_MESSAGE,
  unavailable: 'Invite links are not set up on the server yet. Add INVITE_TOKEN_SECRET and ADMIN_PASSWORD, then redeploy.',
  network: NETWORK_MESSAGE,
}

const FILL_FAILURES: Record<FillFailure, string> = {
  invalid: 'Type the password first.',
  unauthorized: PASSWORD_MESSAGE,
  unavailable:
    'The Google Sheet did not make the links. Check that RSVP_SHEET_SCRIPT_URL and RSVP_SHEET_SECRET are set up (docs/rsvp-google-sheet), then try again.',
  'outdated-script':
    'The Google Sheet script is out of date, so it did not make the links. Paste the new Code.gs and deploy a new version (docs/rsvp-google-sheet), then try again.',
  network: NETWORK_MESSAGE,
}

const INPUT_CLASS =
  'w-full rounded-xl border border-line bg-white/80 px-4 py-3 font-cormorant text-body text-ink placeholder-ink-soft/40 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40'
const LABEL_CLASS = 'block font-cormorant text-body font-semibold text-ink-soft'
const SECONDARY_ACTION_CLASS =
  'inline-flex min-h-[44px] items-center justify-center rounded-full border border-accent px-5 font-cormorant text-xs font-semibold uppercase tracking-wider text-accent transition-colors hover:bg-accent/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50'
const PRIMARY_ACTION_CLASS =
  'min-h-[48px] w-full rounded-xl bg-accent py-3.5 font-cormorant text-sm font-semibold uppercase tracking-[0.15em] text-on-accent shadow-md transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-70'
const ALERT_CLASS =
  'rounded-xl border border-[#B5453A]/30 bg-[#B5453A]/5 px-4 py-3 font-cormorant text-body text-[#8E2F25]'
const STATUS_CLASS = 'font-cormorant text-lead text-ink'
const TAG_CLASS =
  'ml-2 inline-block rounded-full bg-accent/10 px-2.5 py-0.5 align-middle font-cormorant text-xs font-semibold uppercase tracking-wider text-accent'

const buildInviteUrl = (token: string) =>
  `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_URL ?? ''}/?invite=${encodeURIComponent(token)}`

const countLinks = (count: number) => `${count} ${count === 1 ? 'link' : 'links'}`

const madeMessage = (made: number, missingTabs: string[]) => {
  const summary = made === 0 ? 'Every guest already has a link.' : `Made ${made} new ${made === 1 ? 'link' : 'links'} in the guest lists.`

  return missingTabs.length > 0 ? `${summary} Tabs not found: ${missingTabs.join(', ')}.` : summary
}

export default function InviteLinkForm() {
  const [password, setPassword] = useState('')
  const [rows, setRows] = useState<NameRow[]>([{ id: 0, name: '', locale: DEFAULT_LOCALE, elder: false }])
  const [activity, setActivity] = useState<Activity>({ kind: 'idle' })
  const [links, setLinks] = useState<SessionLink[]>([])
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(null)
  const nextRowId = useRef(1)
  const rowInputs = useRef(new Map<number, HTMLInputElement>())
  const passwordInputRef = useRef<HTMLInputElement>(null)

  const isBusy = activity.kind === 'generating' || activity.kind === 'making'
  const newestBatch = links[0]?.batch
  const newest = links.filter((link) => link.batch === newestBatch)
  const earlier = links.filter((link) => link.batch !== newestBatch)

  useEffect(() => {
    if (!copyFeedback) return
    const timer = setTimeout(() => setCopyFeedback(null), COPY_FEEDBACK_MS)

    return () => clearTimeout(timer)
  }, [copyFeedback])

  const newRow = (locale: Locale = DEFAULT_LOCALE): NameRow => ({ id: nextRowId.current++, name: '', locale, elder: false })

  const focusRow = (id: number) => rowInputs.current.get(id)?.focus()

  // Families are often typed one after another, so a new row starts in the language of the row above. Not in its
  // elder-friendly choice: a family's grandparents and grandchildren share a language, not a reading size.
  const addRow = () => {
    const row = newRow(rows[rows.length - 1].locale)
    flushSync(() => setRows((current) => [...current, row]))
    focusRow(row.id)
  }

  const removeRow = (id: number) => {
    const index = rows.findIndex((row) => row.id === id)
    const remaining = rows.filter((row) => row.id !== id)
    flushSync(() => setRows(remaining))
    focusRow(remaining[Math.min(index, remaining.length - 1)].id)
  }

  const updateRow = (id: number, change: Partial<Omit<NameRow, 'id'>>) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...change } : row)))

  const handleGenerate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isBusy) return
    const guests = rows
      .map((row) => ({ guestName: row.name.trim(), locale: row.locale, elder: row.elder }))
      .filter((guest) => guest.guestName.length > 0)
    if (guests.length === 0) {
      setActivity({ kind: 'generate-failed', reason: 'invalid' })
      focusRow(rows[0].id)

      return
    }
    setActivity({ kind: 'generating' })
    try {
      const result = await createInviteTokens({ password, guests })
      if (!result.ok) {
        setActivity({ kind: 'generate-failed', reason: result.reason })

        return
      }
      const row = newRow()
      flushSync(() => {
        setLinks((current) => [
          ...result.invites.map((invite, index) => ({
            id: current.length + index,
            batch: current.length,
            guestName: invite.guestName,
            locale: invite.locale,
            elder: invite.elder,
            url: buildInviteUrl(invite.token),
          })),
          ...current,
        ])
        setRows([row])
        setActivity({ kind: 'generated', count: result.invites.length })
      })
      focusRow(row.id)
    } catch {
      // The network dropped, or the site was redeployed while the page was open.
      setActivity({ kind: 'generate-failed', reason: 'network' })
    }
  }

  const handleMakeGuestListLinks = async () => {
    if (isBusy) return
    if (!passwordInputRef.current?.reportValidity()) return
    setActivity({ kind: 'making' })
    try {
      const result = await makeGuestListLinks({ password })
      setActivity(
        result.ok
          ? { kind: 'made', made: result.made, missingTabs: result.missingTabs }
          : { kind: 'make-failed', reason: result.reason },
      )
    } catch {
      setActivity({ kind: 'make-failed', reason: 'network' })
    }
  }

  const copyLink = async (link: SessionLink) => {
    try {
      await navigator.clipboard.writeText(link.url)
      setCopyFeedback({ id: link.id, copied: true })
    } catch {
      setCopyFeedback({ id: link.id, copied: false })
    }
  }

  const copyLabel = (link: SessionLink) => {
    if (copyFeedback?.id !== link.id) return 'Copy'

    return copyFeedback.copied ? 'Copied' : 'Copy failed, select the link'
  }

  const linkItem = (link: SessionLink) => (
    <li key={link.id} className="space-y-2 py-3">
      <p className="font-cormorant text-body font-semibold text-ink">
        <span>{link.guestName}</span>
        <span className="ml-2 font-cormorant text-sm font-normal text-ink-soft">{ENGLISH_LANGUAGE_NAMES[link.locale]}</span>
        {link.elder && <span className={TAG_CLASS}>Elder-friendly</span>}
      </p>
      <p className="select-all break-all font-cormorant text-sm text-ink-soft">{link.url}</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => copyLink(link)} className={SECONDARY_ACTION_CLASS}>
          <span aria-live="polite">{copyLabel(link)}</span>
        </button>
        <a href={link.url} target="_blank" rel="noopener noreferrer" className={SECONDARY_ACTION_CLASS}>
          Open
        </a>
      </div>
    </li>
  )

  return (
    <section
      aria-labelledby="invite-links-title"
      className="rounded-3xl border border-line bg-white/70 p-6 shadow-sm sm:p-8"
    >
      <h2 id="invite-links-title" className="font-cormorant text-title font-semibold text-ink">
        Invite links
      </h2>
      <p className="mt-1 font-cormorant text-body text-ink-soft">
        Type each guest&apos;s name on its own row and pick their language to get their personal links. When a
        guest opens theirs, the invitation card greets them by name in that language. Tick Elder-friendly for guests
        who need larger, plainer text; the whole site then opens that way for them.
      </p>

      <form onSubmit={handleGenerate} className="mt-6 space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="admin-password" className={LABEL_CLASS}>
            Password
          </label>
          <input
            id="admin-password"
            ref={passwordInputRef}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div role="group" aria-labelledby="guest-lists-title" className="space-y-3 rounded-2xl border border-line bg-paper p-5">
          <h3 id="guest-lists-title" className={LABEL_CLASS}>
            Guest lists
          </h3>
          <p className="font-cormorant text-body text-ink-soft">
            Fills the Link column for every guest in the <span className="whitespace-nowrap">bride-list</span> and{' '}
            <span className="whitespace-nowrap">groom-list</span> tabs of the Google Sheet who has a name on the card.
            Rows with &quot;-&quot; as the name are skipped, and existing links never change.
          </p>
          {activity.kind === 'make-failed' && (
            <p role="alert" className={ALERT_CLASS}>
              {FILL_FAILURES[activity.reason]}
            </p>
          )}
          <button
            type="button"
            onClick={handleMakeGuestListLinks}
            disabled={isBusy}
            aria-busy={activity.kind === 'making'}
            className={PRIMARY_ACTION_CLASS}
          >
            {activity.kind === 'making' ? 'Making…' : 'Make guest-list links'}
          </button>
          {activity.kind === 'made' && (
            <p role="status" className={STATUS_CLASS}>
              {madeMessage(activity.made, activity.missingTabs)}
            </p>
          )}
        </div>

        <fieldset className="space-y-4 sm:space-y-2">
          <legend className={`${LABEL_CLASS} mb-1.5`}>Guests</legend>
          {rows.map((row, index) => (
            <div key={row.id} className="flex items-center gap-2">
              <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
                <input
                  ref={(input) => {
                    if (input) rowInputs.current.set(row.id, input)

                    return () => {
                      rowInputs.current.delete(row.id)
                    }
                  }}
                  type="text"
                  aria-label={`Guest name ${index + 1}`}
                  autoComplete="off"
                  maxLength={MAX_GUEST_NAME_LENGTH}
                  placeholder={index === 0 ? 'e.g. Khun Somchai' : undefined}
                  value={row.name}
                  onChange={(event) => updateRow(row.id, { name: event.target.value })}
                  className={`${INPUT_CLASS} min-w-0 sm:flex-1`}
                />
                <select
                  aria-label={`Language for guest ${index + 1}`}
                  value={row.locale}
                  onChange={(event) => updateRow(row.id, { locale: event.target.value as Locale })}
                  className={`${INPUT_CLASS} sm:w-48 sm:flex-none`}
                >
                  {LOCALES.map((locale) => (
                    <option key={locale} value={locale}>
                      {NATIVE_LANGUAGE_NAMES[locale]}
                    </option>
                  ))}
                </select>
                <label className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 font-cormorant text-body text-ink sm:px-1">
                  <input
                    type="checkbox"
                    aria-label={`Elder-friendly for guest ${index + 1}`}
                    checked={row.elder}
                    onChange={(event) => updateRow(row.id, { elder: event.target.checked })}
                    className="h-5 w-5 shrink-0 cursor-pointer accent-accent"
                  />
                  Elder-friendly
                </label>
              </div>
              {rows.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove ${row.name.trim() || 'this row'}`}
                  onClick={() => removeRow(row.id)}
                  className="inline-flex min-h-[44px] shrink-0 items-center rounded-full px-3 font-cormorant text-xs font-semibold uppercase tracking-wider text-ink-soft transition-colors hover:bg-accent/5 hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <div className="pt-1">
            <button
              type="button"
              onClick={addRow}
              disabled={rows.length >= MAX_INVITES_PER_BATCH}
              className={SECONDARY_ACTION_CLASS}
            >
              <span aria-hidden="true" className="mr-1.5 text-base leading-none">
                +
              </span>
              Add another name
            </button>
          </div>
          {rows.length >= MAX_INVITES_PER_BATCH && (
            <p className="font-cormorant text-body text-ink-soft">
              {MAX_INVITES_PER_BATCH} names is the most at once. Generate these, then add more.
            </p>
          )}
        </fieldset>

        {activity.kind === 'generate-failed' && (
          <p role="alert" className={ALERT_CLASS}>
            {GENERATE_FAILURES[activity.reason]}
          </p>
        )}

        <button
          type="submit"
          disabled={isBusy}
          aria-busy={activity.kind === 'generating'}
          className={PRIMARY_ACTION_CLASS}
        >
          {activity.kind === 'generating' ? 'Generating…' : 'Generate links'}
        </button>

        {activity.kind === 'generated' && (
          <p role="status" className={STATUS_CLASS}>
            Made {countLinks(activity.count)}.
          </p>
        )}
      </form>

      {newest.length > 0 && (
        <div aria-label="Newest links" role="group" className="mt-8 rounded-2xl border border-accent/30 bg-paper px-5 py-2">
          <ul className="divide-y divide-line">{newest.map(linkItem)}</ul>
        </div>
      )}

      {earlier.length > 0 && (
        <div className="mt-8 space-y-3">
          <h3 className="font-cormorant text-lead font-semibold text-ink">Earlier this session</h3>
          <ul className="divide-y divide-line">{earlier.map(linkItem)}</ul>
        </div>
      )}
    </section>
  )
}
