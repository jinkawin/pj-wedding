'use client'

import Link from 'next/link'
import Countdown from '@/components/Countdown'
import AddToCalendar from '@/components/AddToCalendar'
import Icon from '@/components/Icon'
import { CornerFloralDecoration, FloatingPetals } from '@/components/FloralDecorations'
import { useTranslation } from '@/locale/I18nContext'
import { weddingConfig } from '@/configs/app'

type OverviewViewProps = {
  /** The guest whose invite this browser kept, or null. */
  guestName: string | null
}

export default function OverviewView({ guestName }: OverviewViewProps) {
  const { t } = useTranslation()

  return (
    <main className="min-h-screen bg-[#FAF7F1] text-[#3B2A22] px-6 py-12 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Colorful Floral Corner Decorations */}
      <CornerFloralDecoration position="top-left" className="absolute top-0 left-0 z-10" />
      <CornerFloralDecoration position="top-right" className="absolute top-0 right-0 z-10" />
      <CornerFloralDecoration position="bottom-left" className="absolute bottom-0 left-0 z-10" />
      <CornerFloralDecoration position="bottom-right" className="absolute bottom-0 right-0 z-10" />

      {/* Floating Petals */}
      <FloatingPetals count={6} />

      <div className="max-w-2xl w-full text-center space-y-6 z-20 relative">
        {/* Phones pad the greeting so it sits between the top corner flowers instead of over them. */}
        {guestName && (
          <p className="px-16 sm:px-0 font-cormorant font-semibold italic text-xl text-[#5C4033] break-words">
            {t('invitation.dear', { name: guestName })}
          </p>
        )}
        <p className="font-cormorant italic tracking-[0.25em] uppercase text-[#A89070] text-sm">
          {t('overview.subtitle')}
        </p>
        <h1 className="font-vibes text-5xl sm:text-6xl text-[#3B2A22]">
          {t('overview.title')}
        </h1>
        <div className="w-16 h-[1px] bg-[#E0D8C8] mx-auto" />
        <p className="font-cormorant text-lg text-[#5C4033] max-w-md mx-auto">
          {t('overview.description')}
        </p>

        {/* Countdown Timer */}
        <div className="pt-4 pb-2 flex flex-col items-center">
          <Countdown />
          <div className="mt-5 flex flex-col items-center gap-3">
            <AddToCalendar />
            <Link
              href="/location"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-[#C4714A]/40 bg-white/80 hover:bg-[#FAF4EB] text-[#C4714A] font-cormorant text-xs tracking-wider uppercase transition-all duration-200 shadow-sm hover:shadow active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#C4714A]/50"
            >
              <Icon name="map" className="w-4 h-4" />
              <span>{t('overview.map')}</span>
            </Link>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/register"
            className="w-full sm:w-auto font-cormorant uppercase text-xs tracking-[0.18em] px-8 py-3.5 rounded bg-[#C4714A] text-[#FAF4EB] hover:bg-[#A85E38] transition-all shadow-md font-semibold hover:shadow-lg active:scale-98"
          >
            {t('overview.registerNow')}
          </Link>
        </div>

        <section
          aria-labelledby="dress-code-title"
          className="font-cormorant text-lg text-[#5C4033] max-w-md mx-auto rounded-xl border border-[#E0D8C8] bg-white/60 px-5 py-4 space-y-1"
        >
          <h2 id="dress-code-title" className="font-semibold text-2xl text-[#3B2A22]">
            {t('overview.dressCodeTitle')}
          </h2>
          <p>{t('overview.dressCode')}</p>
        </section>

        <p
          role="note"
          className="font-cormorant italic text-lg text-[#5C4033] max-w-md mx-auto rounded-xl border border-[#E0D8C8] bg-white/60 px-5 py-3"
        >
          {t('overview.noAlcohol')}
        </p>
      </div>
    </main>
  )
}
