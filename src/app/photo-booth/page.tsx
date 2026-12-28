'use client'

import React, { useState } from 'react'
import { useTranslation } from '@/locale/I18nContext'
import HeartPhotoBooth from './components/HeartPhotoBooth'
import CapturedGallery, { CapturedPhoto } from './components/CapturedGallery'

export default function PhotoBoothPage() {
  const { t } = useTranslation()
  const [photos, setPhotos] = useState<CapturedPhoto[]>([])

  const handlePhotoCaptured = (dataUrl: string) => {
    const newPhoto: CapturedPhoto = {
      id: `photo-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      dataUrl,
      timestamp: Date.now(),
    }
    setPhotos((prev) => [newPhoto, ...prev])
  }

  const handleDeletePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id))
  }

  return (
    <main className="min-h-screen bg-paper px-4 py-8 text-ink sm:px-6 sm:py-12">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Page Header */}
        <div className="space-y-2 text-center">
          <p className="font-cormorant text-xs font-semibold uppercase tracking-[0.2em] text-accent sm:text-sm">
            {t('photoBooth.subtitle')}
          </p>
          <h1 className="font-vibes text-4xl text-ink sm:text-6xl">
            {t('photoBooth.title')}
          </h1>
          <p className="mx-auto max-w-xl font-cormorant text-xs leading-relaxed text-ink-soft sm:text-sm">
            {t('photoBooth.description')}
          </p>
        </div>

        {/* Active Camera Viewport */}
        <div className="flex flex-col items-center rounded-2xl border border-line bg-white/85 p-4 shadow-sm backdrop-blur-sm sm:p-6">
          <HeartPhotoBooth onPhotoCaptured={handlePhotoCaptured} />
        </div>

        {/* Captured Gallery */}
        <div className="rounded-2xl border border-line bg-white/85 p-4 shadow-sm backdrop-blur-sm sm:p-6">
          <CapturedGallery photos={photos} onDeletePhoto={handleDeletePhoto} />
        </div>
      </div>
    </main>
  )
}
