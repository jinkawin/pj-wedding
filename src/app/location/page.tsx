'use client'

import { weddingConfig } from '@/configs/app'
import { useTranslation } from '@/locale/I18nContext'
import { useWeddingDateText } from '@/hooks/useWeddingDateText'
import { CornerFloralDecoration, FloatingPetals } from '@/components/FloralDecorations'

export default function LocationPage() {
  const { t } = useTranslation()
  const { venueName, mapsEmbedUrl, directMapsUrl } = weddingConfig.location
  const { dateText, timeText } = useWeddingDateText()

  return (
    <main className="min-h-screen bg-[#FAF7F1] text-[#3B2A22] px-4 sm:px-6 py-10 flex flex-col items-center relative overflow-hidden">
      {/* Minimal Decorative Florals */}
      <CornerFloralDecoration position="top-left" className="absolute top-0 left-0 z-10 w-20 sm:w-24 md:w-28 opacity-40" />
      <CornerFloralDecoration position="top-right" className="absolute top-0 right-0 z-10 w-20 sm:w-24 md:w-28 opacity-40" />
      <CornerFloralDecoration position="bottom-left" className="absolute bottom-0 left-0 z-10 w-20 sm:w-24 md:w-28 opacity-40" />
      <CornerFloralDecoration position="bottom-right" className="absolute bottom-0 right-0 z-10 w-20 sm:w-24 md:w-28 opacity-40" />
      <FloatingPetals count={3} />

      <div className="max-w-3xl w-full text-center space-y-4 mb-8 z-20 relative">
        <p className="font-cormorant italic tracking-[0.25em] uppercase text-[#A89070] text-sm">
          {t('location.category')}
        </p>
        <h1 className="font-vibes text-5xl sm:text-6xl text-[#3B2A22]">
          {t('location.title')}
        </h1>
        <div className="w-16 h-[1px] bg-[#E0D8C8] mx-auto" />
        <p className="font-cormorant text-lg text-[#5C4033] max-w-md mx-auto">
          {t('location.city')}
        </p>
      </div>

      {/* Embedded Google Map */}
      <div className="max-w-3xl w-full bg-white p-3 sm:p-4 rounded-md shadow-md border border-[#E0D8C8] space-y-4">
        <div className="relative w-full h-[350px] sm:h-[450px] rounded overflow-hidden bg-[#EEE8DC]">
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
            className="absolute inset-0 rounded focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#C4714A]/50"
          >
            <span className="sr-only">{t('location.openMaps')}</span>
          </a>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 px-2">
          <div className="text-left space-y-1 text-center sm:text-left">
            <h3 className="font-cormorant font-semibold text-lg text-[#3B2A22]">
              {venueName}
            </h3>
            <p className="font-lato text-xs text-[#A89070]">
              <span className="block">{dateText}</span>
              <span className="block">{timeText}</span>
            </p>
          </div>
          <a
            href={directMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-lato uppercase text-xs tracking-[0.15em] px-5 py-2.5 rounded bg-[#C4714A] text-[#FAF4EB] hover:bg-[#A85E38] transition-colors shrink-0"
          >
            {t('location.openMaps')}
          </a>
        </div>
      </div>
    </main>
  )
}
