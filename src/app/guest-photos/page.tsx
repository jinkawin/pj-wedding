'use client'

import { useState } from 'react'
import PhotoSlideshow from '@/app/guest-photos/components/PhotoSlideshow'
import PhotoUploader from '@/app/guest-photos/components/PhotoUploader'
import PhotoWall from '@/app/guest-photos/components/PhotoWall'
import { useWallPhotos } from '@/app/guest-photos/components/useWallPhotos'
import { useTranslation } from '@/locale/I18nContext'

type View = 'wall' | 'slideshow'

const viewButtonClassName = (isActive: boolean) =>
  `min-h-[44px] rounded-full px-5 font-cormorant text-base transition-colors ${
    isActive ? 'bg-[#3B2A22] text-[#FAF4EB]' : 'text-[#5C4033] hover:bg-[#EEE8DC]'
  }`

export default function GuestPhotosPage() {
  const { t } = useTranslation()
  const photos = useWallPhotos()
  const [view, setView] = useState<View>('wall')

  return (
    <main className="relative flex min-h-screen flex-col items-center bg-[#FAF7F1] px-4 py-10 text-[#3B2A22] sm:px-6">
      <div className="mb-8 w-full max-w-3xl space-y-4 text-center">
        <p className="font-cormorant text-sm uppercase italic tracking-[0.25em] text-[#A89070]">
          {t('guestPhotos.subtitle')}
        </p>
        <h1 className="font-vibes text-5xl text-[#3B2A22] sm:text-6xl">{t('guestPhotos.title')}</h1>
        <div className="mx-auto h-[1px] w-16 bg-[#E0D8C8]" />
        <p className="mx-auto max-w-md font-cormorant text-lg text-[#5C4033]">{t('guestPhotos.description')}</p>
      </div>

      <PhotoUploader />

      <section className="mt-10 flex w-full max-w-5xl flex-col items-center gap-6">
        {photos && photos.length > 0 && (
          <div role="group" className="flex gap-1 rounded-full border border-[#E0D8C8] bg-white p-1">
            <button type="button" aria-pressed={view === 'wall'} onClick={() => setView('wall')} className={viewButtonClassName(view === 'wall')}>
              {t('guestPhotos.viewWall')}
            </button>
            <button
              type="button"
              aria-pressed={view === 'slideshow'}
              onClick={() => setView('slideshow')}
              className={viewButtonClassName(view === 'slideshow')}
            >
              {t('guestPhotos.viewSlideshow')}
            </button>
          </div>
        )}
        {photos && photos.length === 0 && (
          <p className="rounded-2xl border border-dashed border-[#E0D8C8] bg-white/60 px-6 py-10 text-center font-cormorant text-lg text-[#5C4033]/80">
            {t('guestPhotos.empty')}
          </p>
        )}
        {photos && photos.length > 0 && (view === 'wall' ? <PhotoWall photos={photos} /> : <PhotoSlideshow photos={photos} />)}
      </section>
    </main>
  )
}
