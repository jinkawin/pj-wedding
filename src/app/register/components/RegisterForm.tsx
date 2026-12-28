'use client'

import { useState } from 'react'
import Link from 'next/link'
import AddToCalendar from '@/components/AddToCalendar'
import Icon from '@/components/Icon'
import { submitRsvp } from '@/app/register/actions'
import { MAX_CHILDREN, MAX_FOLLOWERS, type Attendance, type Party } from '@/app/register/usecase'
import { useTranslation } from '@/locale/I18nContext'

type SubmitStatus = 'editing' | 'sending' | 'failed' | 'submitted'

type RegisterFormProps = {
  initialName?: string
  showBlessings?: boolean
}

type CountStepperProps = {
  id: string
  label: string
  value: number
  max: number
  required?: boolean
  onChange: (next: number) => void
  decreaseLabel: string
  increaseLabel: string
}

function CountStepper({
  id,
  label,
  value,
  max,
  required = false,
  onChange,
  decreaseLabel,
  increaseLabel,
}: CountStepperProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-white/80 px-4 py-2.5">
      <label htmlFor={id} className="font-cormorant text-lg font-semibold text-ink-soft">
        {label} {required && <span className="text-accent">*</span>}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value <= 0}
          aria-label={decreaseLabel}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper text-xl font-semibold text-ink transition-colors hover:bg-linen disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          −
        </button>
        <output
          id={id}
          aria-live="polite"
          className="min-w-[2.5rem] text-center font-cormorant text-xl font-semibold lining-nums tabular-nums text-ink"
        >
          {value}
        </output>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={increaseLabel}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper text-xl font-semibold text-ink transition-colors hover:bg-linen disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          +
        </button>
      </div>
    </div>
  )
}

export default function RegisterForm({ initialName = '', showBlessings = true }: RegisterFormProps) {
  const { t, locale } = useTranslation()
  const [formData, setFormData] = useState({
    name: initialName,
    nickname: '',
    followersCount: 0,
    childrenCount: 0,
    party: 'groom' as Party,
    attendance: 'attending' as Attendance,
  })

  const [status, setStatus] = useState<SubmitStatus>('editing')
  const isSending = status === 'sending'
  const isAttending = formData.attendance === 'attending'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSending) return
    setStatus('sending')
    try {
      const payload = isAttending
        ? { ...formData, locale }
        : { ...formData, followersCount: 0, childrenCount: 0, locale }
      const result = await submitRsvp(payload)
      setStatus(result.ok ? 'submitted' : 'failed')
    } catch {
      // The network dropped, or the site was redeployed while the page was open.
      setStatus('failed')
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-paper px-4 py-12 text-ink sm:px-6">
      <div className="relative z-20 w-full max-w-xl rounded-2xl border border-line bg-white/80 p-6 shadow-sm backdrop-blur-md transition-all duration-300 sm:p-10">
        {/* Header */}
        <div className="mb-8 space-y-2 text-center">
          <p className="font-cormorant text-xs uppercase italic tracking-[0.25em] text-muted sm:text-sm">
            {t('register.category')}
          </p>
          <h1 className="font-vibes text-[2.5rem] leading-tight text-ink sm:text-6xl">
            {t('register.title')}
          </h1>
          <p className="mx-auto max-w-md font-cormorant text-base text-ink-soft sm:text-lg">
            {t('register.subtitle')}
          </p>
        </div>

        {status === 'submitted' ? (
          <div className="space-y-5 py-6 text-center animate-fadeIn">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 text-accent">
              <Icon name="sparkles" className="h-8 w-8" />
            </div>
            <h2 className="font-cormorant text-2xl font-bold text-ink sm:text-3xl">
              {t('register.thankYou', { name: formData.nickname || formData.name || 'Guest' })}
            </h2>
            <p className="mx-auto max-w-sm font-cormorant text-base text-ink-soft sm:text-lg">
              {t('register.submittedMessage')}
            </p>

            {/* Next actions */}
            <div className="flex flex-col items-center justify-center gap-3 pt-2">
              {isAttending && <AddToCalendar />}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/location"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-line bg-paper px-5 py-2 font-cormorant text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:bg-linen focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Icon name="map" className="h-4 w-4 text-accent" />
                  <span>{t('register.venueMap')}</span>
                </Link>
                {showBlessings && (
                  <Link
                    href="/blessings"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-line bg-paper px-5 py-2 font-cormorant text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:bg-linen focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Icon name="pen" className="h-4 w-4 text-accent" />
                    <span>{t('register.writeBlessing')}</span>
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={() => setStatus('editing')}
                className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-full border border-accent px-6 py-2.5 font-cormorant text-xs font-semibold uppercase tracking-wider text-accent transition-colors hover:bg-accent/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {t('register.editResponse')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Attendance Choice — first so declining hides irrelevant guest-count fields */}
            <fieldset className="space-y-2">
              <legend className="block font-cormorant text-lg font-semibold text-ink-soft">
                {t('register.attendanceLabel')} <span className="text-accent">*</span>
              </legend>
              <div className="attendance-choices grid grid-cols-2 gap-3" role="group">
                <button
                  type="button"
                  aria-pressed={formData.attendance === 'attending'}
                  onClick={() => setFormData({ ...formData, attendance: 'attending' })}
                  className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-3 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    formData.attendance === 'attending'
                      ? 'border-accent bg-accent/10 font-semibold text-accent shadow-sm ring-1 ring-accent'
                      : 'border-line bg-white/80 text-ink-soft hover:bg-white'
                  }`}
                >
                  <Icon name="check" className="h-4 w-4 shrink-0" />
                  <span className="font-cormorant text-base sm:text-lg">{t('register.acceptOption')}</span>
                </button>

                <button
                  type="button"
                  aria-pressed={formData.attendance === 'declined'}
                  onClick={() => setFormData({ ...formData, attendance: 'declined' })}
                  className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-3 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    formData.attendance === 'declined'
                      ? 'border-ink-soft bg-ink-soft/10 font-semibold text-ink shadow-sm ring-1 ring-ink-soft'
                      : 'border-line bg-white/80 text-ink-soft hover:bg-white'
                  }`}
                >
                  <Icon name="rsvp" className="h-4 w-4 shrink-0" />
                  <span className="font-cormorant text-base sm:text-lg">{t('register.declineOption')}</span>
                </button>
              </div>
            </fieldset>

            {/* Name & Nickname Group */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="name" className="block font-cormorant text-lg font-semibold text-ink-soft">
                  {t('register.nameLabel')} <span className="text-accent">*</span>
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  placeholder={t('register.namePlaceholder')}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-xl border border-line bg-white/85 px-4 py-3 font-cormorant text-lg text-ink placeholder-ink-soft/50 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="nickname" className="block font-cormorant text-lg font-semibold text-ink-soft">
                  {t('register.nicknameLabel')} <span className="text-accent">*</span>
                </label>
                <input
                  id="nickname"
                  name="nickname"
                  type="text"
                  autoComplete="nickname"
                  required
                  placeholder={t('register.nicknamePlaceholder')}
                  value={formData.nickname}
                  onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                  className="w-full rounded-xl border border-line bg-white/85 px-4 py-3 font-cormorant text-lg text-ink placeholder-ink-soft/50 transition-all focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
                />
              </div>
            </div>

            {isAttending && (
              <>
                {/* Guest Side Selection */}
                <fieldset className="space-y-2">
                  <legend className="block font-cormorant text-lg font-semibold text-ink-soft">
                    {t('register.partyLabel')} <span className="text-accent">*</span>
                  </legend>
                  <div className="grid grid-cols-2 gap-3" role="group">
                    <button
                      type="button"
                      aria-pressed={formData.party === 'groom'}
                      onClick={() => setFormData({ ...formData, party: 'groom' })}
                      className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-3 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        formData.party === 'groom'
                          ? 'border-accent bg-accent/10 font-semibold text-accent shadow-sm ring-1 ring-accent'
                          : 'border-line bg-white/80 text-ink-soft hover:bg-white'
                      }`}
                    >
                      <span className="font-cormorant text-base sm:text-lg">{t('register.groomPartyOption')}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={formData.party === 'bride'}
                      onClick={() => setFormData({ ...formData, party: 'bride' })}
                      className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-3 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        formData.party === 'bride'
                          ? 'border-accent bg-accent/10 font-semibold text-accent shadow-sm ring-1 ring-accent'
                          : 'border-line bg-white/80 text-ink-soft hover:bg-white'
                      }`}
                    >
                      <span className="font-cormorant text-base sm:text-lg">{t('register.bridePartyOption')}</span>
                    </button>
                  </div>
                </fieldset>

                {/* Accessible Steppers for Additional Guests and Children */}
                <div className="space-y-3">
                  <CountStepper
                    id="followersCount"
                    label={t('register.followersLabel')}
                    value={formData.followersCount}
                    max={MAX_FOLLOWERS}
                    required
                    onChange={(next) => setFormData({ ...formData, followersCount: next })}
                    decreaseLabel={t('register.decreaseCount', { label: t('register.followersLabel') })}
                    increaseLabel={t('register.increaseCount', { label: t('register.followersLabel') })}
                  />

                  <CountStepper
                    id="childrenCount"
                    label={t('register.childrenLabel')}
                    value={formData.childrenCount}
                    max={MAX_CHILDREN}
                    onChange={(next) => setFormData({ ...formData, childrenCount: next })}
                    decreaseLabel={t('register.decreaseCount', { label: t('register.childrenLabel') })}
                    increaseLabel={t('register.increaseCount', { label: t('register.childrenLabel') })}
                  />
                </div>
              </>
            )}

            {/* Submit Button */}
            <div className="space-y-3 pt-2">
              {status === 'failed' && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#B5453A]/30 bg-[#B5453A]/5 px-4 py-3 font-cormorant text-lg text-[#8E2F25]"
                >
                  {t('register.submitError')}
                </p>
              )}
              <button
                type="submit"
                disabled={isSending}
                aria-busy={isSending}
                className="min-h-[52px] w-full rounded-xl bg-accent py-4 font-cormorant text-xs font-semibold uppercase tracking-[0.15em] text-on-accent shadow-md transition-all hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 sm:text-sm"
              >
                {isSending ? t('register.sending') : t('register.submitButton')}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  )
}
