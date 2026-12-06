'use client'

import { useEffect, useRef, useState } from 'react'
import { createInviteToken } from '@/app/admin/actions'
import type { InviteResult } from '@/app/admin/usecase'
import { MAX_GUEST_NAME_LENGTH } from '@/libs/guestName'

type InviteFailure = Extract<InviteResult, { ok: false }>['reason'] | 'network'
type FormStatus = 'ready' | 'sending' | InviteFailure
type InviteLink = { id: number; guestName: string; url: string }
type CopyFeedback = { id: number; copied: boolean }

const COPY_FEEDBACK_MS = 2000

const FAILURE_MESSAGES: Record<InviteFailure, string> = {
  invalid: `Type the guest's name (up to ${MAX_GUEST_NAME_LENGTH} characters) and the password.`,
  unauthorized: 'That password is not right. Check it and try again.',
  unavailable: 'Invite links are not set up on the server yet. Add INVITE_TOKEN_SECRET and ADMIN_PASSWORD, then redeploy.',
  network: 'Could not reach the server. Check the connection and try again.',
}

const INPUT_CLASS =
  'w-full rounded-xl border border-line bg-white/80 px-4 py-3 font-cormorant text-body text-ink placeholder-ink-soft/40 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40'
const LABEL_CLASS = 'block font-cormorant text-body font-semibold text-ink-soft'
const SECONDARY_ACTION_CLASS =
  'inline-flex min-h-[44px] items-center justify-center rounded-full border border-accent px-5 font-lato text-xs font-semibold uppercase tracking-wider text-accent transition-colors hover:bg-accent/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'

const buildInviteUrl = (token: string) =>
  `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_URL ?? ''}/?invite=${encodeURIComponent(token)}`

export default function InviteLinkForm() {
  const [password, setPassword] = useState('')
  const [guestName, setGuestName] = useState('')
  const [status, setStatus] = useState<FormStatus>('ready')
  const [links, setLinks] = useState<InviteLink[]>([])
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const isSending = status === 'sending'
  const failure = status === 'ready' || status === 'sending' ? null : status
  const [newest, ...earlier] = links

  useEffect(() => {
    if (!copyFeedback) return
    const timer = setTimeout(() => setCopyFeedback(null), COPY_FEEDBACK_MS)

    return () => clearTimeout(timer)
  }, [copyFeedback])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSending) return
    setStatus('sending')
    try {
      const result = await createInviteToken({ password, guestName })
      if (!result.ok) {
        setStatus(result.reason)

        return
      }
      const url = buildInviteUrl(result.token)
      setLinks((current) => [{ id: current.length, guestName: result.guestName, url }, ...current])
      setGuestName('')
      setStatus('ready')
      nameInputRef.current?.focus()
    } catch {
      // The network dropped, or the site was redeployed while the page was open.
      setStatus('network')
    }
  }

  const copyLink = async (link: InviteLink) => {
    try {
      await navigator.clipboard.writeText(link.url)
      setCopyFeedback({ id: link.id, copied: true })
    } catch {
      setCopyFeedback({ id: link.id, copied: false })
    }
  }

  const copyLabel = (link: InviteLink) => {
    if (copyFeedback?.id !== link.id) return 'Copy'

    return copyFeedback.copied ? 'Copied' : 'Copy failed, select the link'
  }

  const copyButton = (link: InviteLink) => (
    <button type="button" onClick={() => copyLink(link)} className={SECONDARY_ACTION_CLASS}>
      <span aria-live="polite">{copyLabel(link)}</span>
    </button>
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
        Type a guest&apos;s name to get their personal link. When they open it, the invitation card greets them by name.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="admin-password" className={LABEL_CLASS}>
            Password
          </label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="guest-name" className={LABEL_CLASS}>
            Guest name
          </label>
          <input
            id="guest-name"
            ref={nameInputRef}
            type="text"
            autoComplete="off"
            required
            maxLength={MAX_GUEST_NAME_LENGTH}
            placeholder="e.g. Khun Somchai"
            value={guestName}
            onChange={(event) => setGuestName(event.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        {failure && (
          <p
            role="alert"
            className="rounded-xl border border-[#B5453A]/30 bg-[#B5453A]/5 px-4 py-3 font-cormorant text-body text-[#8E2F25]"
          >
            {FAILURE_MESSAGES[failure]}
          </p>
        )}

        <button
          type="submit"
          disabled={isSending}
          aria-busy={isSending}
          className="min-h-[48px] w-full rounded-xl bg-accent py-3.5 font-lato text-sm font-semibold uppercase tracking-[0.15em] text-on-accent shadow-md transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 disabled:cursor-wait disabled:opacity-70"
        >
          {isSending ? 'Generating…' : 'Generate link'}
        </button>
      </form>

      {newest && (
        <div aria-label="Newest link" role="group" className="mt-8 space-y-3 rounded-2xl border border-accent/30 bg-paper p-5">
          <p role="status" className="font-cormorant text-lead text-ink">
            Link for <span className="font-semibold">{newest.guestName}</span>
          </p>
          <p className="select-all break-all font-lato text-sm text-ink-soft">{newest.url}</p>
          <div className="flex flex-wrap gap-3">
            {copyButton(newest)}
            <a href={newest.url} target="_blank" rel="noopener noreferrer" className={SECONDARY_ACTION_CLASS}>
              Open
            </a>
          </div>
        </div>
      )}

      {earlier.length > 0 && (
        <div className="mt-8 space-y-3">
          <h3 className="font-cormorant text-lead font-semibold text-ink">Earlier this session</h3>
          <ul className="divide-y divide-line">
            {earlier.map((link) => (
              <li key={link.id} className="space-y-2 py-3">
                <p className="font-cormorant text-body font-semibold text-ink">{link.guestName}</p>
                <p className="select-all break-all font-lato text-sm text-ink-soft">{link.url}</p>
                {copyButton(link)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
