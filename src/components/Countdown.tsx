'use client'

import { useEffect, useState } from 'react'
import { weddingConfig } from '@/configs/app'
import { useTranslation } from '@/locale/I18nContext'
import { useWeddingDateText } from '@/hooks/useWeddingDateText'

type TimeLeft = {
  days: number
  hours: number
  minutes: number
  seconds: number
}

function calculateTimeLeft(targetDate: Date): TimeLeft {
  const diff = targetDate.getTime() - Date.now()
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 }

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / 1000 / 60) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  }
}

function CountdownUnit({ value, label }: { value: number | null; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="flex h-12 w-12 items-center justify-center rounded font-cormorant text-xl font-semibold lining-nums tabular-nums text-on-accent shadow-sm sm:h-14 sm:w-14 sm:text-2xl"
        style={{ background: 'linear-gradient(135deg, #9A5230 0%, #7D4022 100%)' }}
        aria-hidden="true"
      >
        {value === null ? '--' : String(value).padStart(2, '0')}
      </div>
      <span
        className="font-cormorant uppercase text-muted"
        style={{ fontSize: '0.65rem', letterSpacing: '0.15em' }}
      >
        {label}
      </span>
    </div>
  )
}

export default function Countdown() {
  const { t } = useTranslation()
  const { dateText, timeText } = useWeddingDateText()
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null)

  useEffect(() => {
    const targetDate = new Date(weddingConfig.weddingDate)
    setTimeLeft(calculateTimeLeft(targetDate))

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetDate))
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  return (
    <div className="flex flex-col items-center">
      <p className="mb-1 font-cormorant text-lg font-semibold tracking-wide text-ink-soft sm:text-xl">
        <span className="block">{dateText}</span>
        <span className="block">{timeText}</span>
        <span className="block">{weddingConfig.location.venueName}</span>
      </p>
      <p className="mb-3 font-cormorant text-sm italic text-muted">
        {t('countdown.title')}
      </p>
      <div className="flex items-end justify-center gap-2 sm:gap-3" aria-live="polite" aria-label={t('countdown.ariaLabel')}>
        <CountdownUnit value={timeLeft?.days ?? null} label={t('countdown.days')} />
        <span className="pb-4 font-cormorant text-xl font-semibold text-accent sm:text-2xl" aria-hidden="true">:</span>
        <CountdownUnit value={timeLeft?.hours ?? null} label={t('countdown.hours')} />
        <span className="pb-4 font-cormorant text-xl font-semibold text-accent sm:text-2xl" aria-hidden="true">:</span>
        <CountdownUnit value={timeLeft?.minutes ?? null} label={t('countdown.minutes')} />
        <span className="pb-4 font-cormorant text-xl font-semibold text-accent sm:text-2xl" aria-hidden="true">:</span>
        <CountdownUnit value={timeLeft?.seconds ?? null} label={t('countdown.seconds')} />
      </div>
    </div>
  )
}
