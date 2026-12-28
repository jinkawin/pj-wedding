'use client'

import Link from 'next/link'
import Countdown from '@/components/Countdown'
import AddToCalendar from '@/components/AddToCalendar'
import Icon from '@/components/Icon'
import { CornerFloralDecoration, FloatingPetals } from '@/components/FloralDecorations'
import { useTranslation } from '@/locale/I18nContext'

type OverviewViewProps = {
  /** The guest whose invite this browser kept, or null. */
  guestName: string | null
}

export default function OverviewView({ guestName }: OverviewViewProps) {
  const { t } = useTranslation()

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-paper px-6 py-12 text-ink">
      <CornerFloralDecoration position="top-left" className="absolute left-0 top-0 z-10" />
      <CornerFloralDecoration position="top-right" className="absolute right-0 top-0 z-10" />
      <CornerFloralDecoration position="bottom-left" className="absolute bottom-0 left-0 z-10" />
      <CornerFloralDecoration position="bottom-right" className="absolute bottom-0 right-0 z-10" />

      <FloatingPetals count={6} />

      <div className="relative z-20 w-full max-w-2xl space-y-6 text-center">
        {/* Phones pad the greeting so it sits between the top corner flowers and floating utility controls. */}
        {guestName && (
          <p className="break-words px-20 font-cormorant text-xl font-semibold italic text-ink-soft sm:px-0">
            {t('invitation.dear', { name: guestName })}
          </p>
        )}
        <p className="font-cormorant text-sm uppercase italic tracking-[0.25em] text-muted">
          {t('overview.subtitle')}
        </p>
        <h1 className="font-vibes text-5xl text-ink sm:text-6xl">
          {t('overview.title')}
        </h1>
        <div className="mx-auto h-[1px] w-16 bg-line" />
        <p className="mx-auto max-w-md font-cormorant text-lg leading-relaxed text-ink-soft">
          {t('overview.description')}
        </p>

        {/* Countdown Timer */}
        <div className="flex flex-col items-center pb-2 pt-4">
          <Countdown />
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <AddToCalendar />
            <Link
              href="/location"
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-accent/40 bg-white/85 px-4 py-2 font-cormorant text-xs font-semibold uppercase tracking-wider text-accent shadow-sm transition-all duration-200 hover:bg-ivory hover:shadow active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
            >
              <Icon name="map" className="h-4 w-4" />
              <span>{t('overview.map')}</span>
            </Link>
          </div>
        </div>

        {/* Primary RSVP Action */}
        <div className="flex flex-col items-center justify-center gap-3 pt-4 sm:flex-row">
          <Link
            href="/register"
            className="w-full rounded-full bg-accent px-8 py-3.5 font-cormorant text-xs font-semibold uppercase tracking-[0.18em] text-on-accent shadow-md transition-all hover:bg-accent-hover hover:shadow-lg active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:w-auto"
          >
            {t('overview.registerNow')}
          </Link>
        </div>

        {/* Dress Code Card (prominent stationery note) */}
        <section
          aria-labelledby="dress-code-title"
          className="mx-auto max-w-md space-y-2 rounded-2xl border border-line bg-white/85 px-6 py-5 shadow-sm"
        >
          <span
            aria-hidden="true"
            className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent"
          >
            <Icon name="sparkles" className="h-5 w-5" />
          </span>
          <h2 id="dress-code-title" className="font-cormorant text-2xl font-semibold text-ink">
            {t('overview.dressCodeTitle')}
          </h2>
          <p className="font-cormorant text-lg leading-relaxed text-ink-soft">{t('overview.dressCode')}</p>
        </section>

        {/* No-Alcohol Callout (quieter secondary note) */}
        <div
          role="note"
          className="mx-auto flex max-w-md items-start justify-center gap-2.5 rounded-2xl border border-line/80 bg-[#F4ECE1]/75 px-5 py-3.5 text-left font-cormorant text-base italic text-ink-soft sm:text-lg"
        >
          <Icon name="info" className="mt-0.5 h-5 w-5 shrink-0 text-muted" />
          <span>{t('overview.noAlcohol')}</span>
        </div>
      </div>
    </main>
  )
}
