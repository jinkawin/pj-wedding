'use client'

import { useState } from 'react'
import { submitRsvp } from '@/app/register/actions'
import { MAX_CHILDREN, MAX_FOLLOWERS, type Attendance, type Party } from '@/app/register/usecase'
import { useTranslation } from '@/locale/I18nContext'

type SubmitStatus = 'editing' | 'sending' | 'failed' | 'submitted'

// React leaves a number input alone while its text equals the value as a number, so "05" would stay for 5. Text is compared exactly.
const toFieldText = (count: number) => String(count)

// Typing then replaces the number. Without this, a tap before the 0 turns a typed 5 into 50.
const selectNumber = (e: React.MouseEvent<HTMLInputElement>) => e.currentTarget.select()

const toCount = (typed: string, min: number, max: number) => Math.min(max, Math.max(min, parseInt(typed, 10) || min))

export default function RegisterPage() {
  const { t, locale } = useTranslation()
  const [formData, setFormData] = useState({
    name: '',
    nickname: '',
    followersCount: 0,
    childrenCount: 0,
    party: 'groom' as Party,
    attendance: 'attending' as Attendance,
  })

  const [status, setStatus] = useState<SubmitStatus>('editing')
  const isSending = status === 'sending'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSending) return
    setStatus('sending')
    try {
      const result = await submitRsvp({ ...formData, locale })
      setStatus(result.ok ? 'submitted' : 'failed')
    } catch {
      // The network dropped, or the site was redeployed while the page was open.
      setStatus('failed')
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF7F1] text-[#3B2A22] px-4 sm:px-6 py-12 flex items-center justify-center relative overflow-hidden">
      <div className="w-full max-w-xl bg-white/70 backdrop-blur-md border border-[#E0D8C8] rounded-3xl p-6 sm:p-10 shadow-sm transition-all duration-300 z-20 relative">

        {/* Header */}
        <div className="text-center space-y-2 mb-8">
          <p className="font-cormorant italic tracking-[0.25em] uppercase text-[#A89070] text-xs sm:text-sm">
            {t('register.category')}
          </p>
          <h1 className="font-vibes text-[2.5rem] leading-tight sm:text-6xl text-[#3B2A22]">
            {t('register.title')}
          </h1>
          <p className="font-cormorant text-base sm:text-lg text-[#5C4033] max-w-md mx-auto">
            {t('register.subtitle')}
          </p>
        </div>

        {status === 'submitted' ? (
          <div className="text-center py-8 space-y-4 animate-fade-in">
            <div className="w-16 h-16 bg-[#C4714A]/10 text-[#C4714A] rounded-full flex items-center justify-center mx-auto text-2xl">
              ✨
            </div>
            <h2 className="font-cormorant font-bold text-2xl sm:text-3xl text-[#3B2A22]">
              {t('register.thankYou', { name: formData.nickname || formData.name || 'Guest' })}
            </h2>
            <p className="font-cormorant text-base sm:text-lg text-[#5C4033] max-w-sm mx-auto">
              {t('register.submittedMessage')}
            </p>
            <button
              onClick={() => setStatus('editing')}
              className="mt-4 px-6 py-2.5 rounded-full border border-[#C4714A] text-[#C4714A] font-cormorant text-xs uppercase tracking-wider hover:bg-[#C4714A]/5 transition-colors"
            >
              {t('register.editResponse')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name & Nickname Group */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="name"
                  className="block font-cormorant text-lg font-semibold text-[#5C4033]"
                >
                  {t('register.nameLabel')} <span className="text-[#C4714A]">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  placeholder={t('register.namePlaceholder')}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/80 border border-[#E0D8C8] text-[#3B2A22] placeholder-[#5C4033]/40 font-cormorant text-lg focus:outline-none focus:ring-2 focus:ring-[#C4714A]/40 focus:border-[#C4714A] transition-all"
                />
              </div>

              {/* Nickname */}
              <div className="space-y-1.5">
                <label
                  htmlFor="nickname"
                  className="block font-cormorant text-lg font-semibold text-[#5C4033]"
                >
                  {t('register.nicknameLabel')} <span className="text-[#C4714A]">*</span>
                </label>
                <input
                  id="nickname"
                  type="text"
                  required
                  placeholder={t('register.nicknamePlaceholder')}
                  value={formData.nickname}
                  onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/80 border border-[#E0D8C8] text-[#3B2A22] placeholder-[#5C4033]/40 font-cormorant text-lg focus:outline-none focus:ring-2 focus:ring-[#C4714A]/40 focus:border-[#C4714A] transition-all"
                />
              </div>
            </div>

            {/* Groom Mate or Bride Mate Selection */}
            <div className="space-y-2">
              <label className="block font-cormorant text-lg font-semibold text-[#5C4033]">
                {t('register.partyLabel')} <span className="text-[#C4714A]">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, party: 'groom' })}
                  className={`py-3 px-4 rounded-xl border text-center transition-all flex items-center justify-center gap-2 ${formData.party === 'groom'
                      ? 'border-[#C4714A] bg-[#C4714A]/10 text-[#C4714A] font-semibold shadow-sm ring-1 ring-[#C4714A]'
                      : 'border-[#E0D8C8] bg-white/80 text-[#5C4033]/80 hover:bg-white'
                    }`}
                >
                  <span className="font-cormorant text-base sm:text-lg">{t('register.groomPartyOption')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, party: 'bride' })}
                  className={`py-3 px-4 rounded-xl border text-center transition-all flex items-center justify-center gap-2 ${formData.party === 'bride'
                      ? 'border-[#C4714A] bg-[#C4714A]/10 text-[#C4714A] font-semibold shadow-sm ring-1 ring-[#C4714A]'
                      : 'border-[#E0D8C8] bg-white/80 text-[#5C4033]/80 hover:bg-white'
                    }`}
                >
                  <span className="font-cormorant text-base sm:text-lg">{t('register.bridePartyOption')}</span>
                </button>
              </div>
            </div>

            {/* Number of Followers */}
            <div className="space-y-1.5">
              <label
                htmlFor="followersCount"
                className="block font-cormorant text-lg font-semibold text-[#5C4033]"
              >
                {t('register.followersLabel')} <span className="text-[#C4714A]">*</span>
              </label>
              <input
                id="followersCount"
                type="number"
                min={0}
                max={MAX_FOLLOWERS}
                required
                placeholder="0"
                value={toFieldText(formData.followersCount)}
                onClick={selectNumber}
                onChange={(e) => setFormData({ ...formData, followersCount: toCount(e.target.value, 0, MAX_FOLLOWERS) })}
                className="w-full px-4 py-3 rounded-xl bg-white/80 border border-[#E0D8C8] text-[#3B2A22] placeholder-[#5C4033]/40 font-cormorant text-lg lining-nums focus:outline-none focus:ring-2 focus:ring-[#C4714A]/40 focus:border-[#C4714A] transition-all"
              />
            </div>

            {/* Number of Children */}
            <div className="space-y-1.5">
              <label
                htmlFor="childrenCount"
                className="block font-cormorant text-lg font-semibold text-[#5C4033]"
              >
                {t('register.childrenLabel')}
              </label>
              <input
                id="childrenCount"
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_CHILDREN}
                placeholder="0"
                value={toFieldText(formData.childrenCount)}
                onClick={selectNumber}
                onChange={(e) => setFormData({ ...formData, childrenCount: toCount(e.target.value, 0, MAX_CHILDREN) })}
                className="w-full px-4 py-3 rounded-xl bg-white/80 border border-[#E0D8C8] text-[#3B2A22] placeholder-[#5C4033]/40 font-cormorant text-lg lining-nums focus:outline-none focus:ring-2 focus:ring-[#C4714A]/40 focus:border-[#C4714A] transition-all"
              />
            </div>

            {/* Attendance Choice */}
            <div className="space-y-2 pt-2">
              <label className="block font-cormorant text-lg font-semibold text-[#5C4033]">
                {t('register.attendanceLabel')} <span className="text-[#C4714A]">*</span>
              </label>
              <div className="attendance-choices grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, attendance: 'attending' })}
                  className={`py-3.5 px-4 rounded-xl border text-center transition-all flex items-center justify-center gap-2 ${formData.attendance === 'attending'
                      ? 'border-[#C4714A] bg-[#C4714A]/10 text-[#C4714A] font-semibold shadow-sm ring-1 ring-[#C4714A]'
                      : 'border-[#E0D8C8] bg-white/80 text-[#5C4033]/80 hover:bg-white'
                    }`}
                >
                  <span>🎉</span>
                  <span className="font-cormorant text-base sm:text-lg">{t('register.acceptOption')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, attendance: 'declined' })}
                  className={`py-3.5 px-4 rounded-xl border text-center transition-all flex items-center justify-center gap-2 ${formData.attendance === 'declined'
                      ? 'border-[#5C4033] bg-[#5C4033]/10 text-[#3B2A22] font-semibold shadow-sm ring-1 ring-[#5C4033]'
                      : 'border-[#E0D8C8] bg-white/80 text-[#5C4033]/80 hover:bg-white'
                    }`}
                >
                  <span>✉️</span>
                  <span className="font-cormorant text-base sm:text-lg">{t('register.declineOption')}</span>
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 space-y-3">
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
                className="w-full py-4 rounded-xl bg-[#C4714A] text-white font-cormorant font-semibold text-xs sm:text-sm uppercase tracking-[0.15em] hover:bg-[#b05f3a] focus:ring-4 focus:ring-[#C4714A]/30 transition-all shadow-md active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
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
