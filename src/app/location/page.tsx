'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { weddingConfig } from '@/configs/app'
import { useTranslation } from '@/locale/I18nContext'
import { useWeddingDateText } from '@/hooks/useWeddingDateText'

export default function LocationPage() {
  const { t } = useTranslation()
  const { venueName, area, mapsEmbedUrl, directMapsUrl } = weddingConfig.location
  const { dateText, timeText } = useWeddingDateText()
  const [copied, setCopied] = useState(false)
  const resetTimerRef = useRef<number | null>(null)
  const fullAddress = `${venueName}, ${area}`

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current)
    }
  }, [])

  const handleCopyAddress = async () => {
    let ok = false
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(fullAddress)
        ok = true
      } catch {
        ok = false
      }
    }
    if (!ok) {
      try {
        const helper = document.createElement('textarea')
        helper.value = fullAddress
        helper.setAttribute('readonly', '')
        helper.style.position = 'fixed'
        helper.style.opacity = '0'
        document.body.appendChild(helper)
        helper.select()
        ok = document.execCommand('copy')
        document.body.removeChild(helper)
      } catch {
        ok = false
      }
    }
    if (ok) {
      setCopied(true)
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current)
      resetTimerRef.current = window.setTimeout(() => setCopied(false), 2500)
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center overflow-hidden bg-paper px-4 py-10 text-ink sm:px-6">
      <div className="relative z-20 mb-8 w-full max-w-3xl space-y-4 text-center">
        <p className="font-cormorant text-sm uppercase italic tracking-[0.25em] text-muted">
          {t('location.category')}
        </p>
        <h1 className="font-vibes text-5xl text-ink sm:text-6xl">
          {t('location.title')}
        </h1>
        <div className="mx-auto h-[1px] w-16 bg-line" />
        <p className="mx-auto max-w-md font-cormorant text-lg text-ink-soft">
          {venueName}
        </p>
      </div>

      <div className="w-full max-w-3xl space-y-6">
        {/* Embedded Google Map */}
        <div className="space-y-4 rounded-2xl border border-line bg-white p-3 shadow-md sm:p-4">
          <div className="relative h-[350px] w-full overflow-hidden rounded-xl bg-[#EEE8DC] sm:h-[450px]">
            <iframe
              title="Wedding Venue Location Map"
              src={mapsEmbedUrl}
              width="100%"
              height="100%"
              className="pointer-events-none"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              tabIndex={-1}
              aria-hidden="true"
            />
            <a
              href={directMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('location.openMaps')}
              className="absolute inset-0 rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-accent/60"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-line bg-paper/95 px-3.5 py-1.5 font-cormorant text-sm font-semibold text-ink shadow-md backdrop-blur-sm"
              >
                <Icon name="external" className="h-4 w-4 text-accent" />
                <span>{t('location.tapToOpenMap')}</span>
              </span>
            </a>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 px-2 pt-2 sm:flex-row">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="font-cormorant text-lg font-semibold text-ink">
                {venueName}
              </h3>
              <p className="font-cormorant text-sm text-ink-soft">{area}</p>
              <p className="font-cormorant text-xs text-muted">
                <span className="block">{dateText}</span>
                <span className="block">{timeText}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-line bg-paper px-4 py-2 font-cormorant text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-linen focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Icon name={copied ? 'check' : 'copy'} className="h-4 w-4 text-accent" />
                <span>{copied ? t('location.copied') : t('location.copyAddress')}</span>
              </button>
              <a
                href={directMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-accent px-5 py-2.5 font-cormorant text-xs font-semibold uppercase tracking-[0.15em] text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                {t('location.openMaps')}
              </a>
            </div>
          </div>
          <span role="status" className="sr-only">
            {copied ? t('location.copied') : ''}
          </span>
        </div>

        {/* Practical Arrival Details */}
        <section
          aria-labelledby="arrival-title"
          className="space-y-4 rounded-2xl border border-line bg-white/85 p-5 shadow-sm sm:p-6"
        >
          <h2 id="arrival-title" className="font-cormorant text-2xl font-semibold text-ink">
            {t('location.arrivalTitle')}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-line/70 bg-paper/70 p-4">
              <span
                aria-hidden="true"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent"
              >
                <Icon name="car" className="h-5 w-5" />
              </span>
              <div className="space-y-0.5">
                <h3 className="font-cormorant text-lg font-semibold text-ink">{t('location.parkingTitle')}</h3>
                <p className="font-cormorant text-base text-ink-soft">{t('location.parkingDetails')}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-line/70 bg-paper/70 p-4">
              <span
                aria-hidden="true"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent"
              >
                <Icon name="directions" className="h-5 w-5" />
              </span>
              <div className="space-y-0.5">
                <h3 className="font-cormorant text-lg font-semibold text-ink">{t('location.taxiTitle')}</h3>
                <p className="font-cormorant text-base text-ink-soft">{t('location.taxiDetails')}</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
