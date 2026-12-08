'use client'

import { useEffect, useRef, useState } from 'react'
import DriveImage, { driveImageUrls } from '@/app/guest-photos/components/DriveImage'
import type { GuestPhoto } from '@/app/guest-photos/usecase'
import { useTranslation } from '@/locale/I18nContext'

export const NEXT_EVERY_MS = 5000
const SLIDE_WIDTH = 1600

/** One photo at a time, made for a TV or projector at the reception. */
export default function PhotoSlideshow({ photos }: { photos: GuestPhoto[] }) {
  const { t } = useTranslation()
  const frameRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (photos.length < 2) return
    const timer = setInterval(() => setIndex((current) => current + 1), NEXT_EVERY_MS)

    return () => clearInterval(timer)
  }, [photos.length])

  const photo = photos[index % photos.length]
  const upcomingId = photos[(index + 1) % photos.length].id

  // The next photo loads while this one shows, so the change never shows a blank frame.
  useEffect(() => {
    new Image().src = driveImageUrls(upcomingId, SLIDE_WIDTH)[0]
  }, [upcomingId])

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div
        ref={frameRef}
        className="relative aspect-[4/3] max-h-[75vh] w-full overflow-hidden rounded-md bg-[#2B1F19] shadow-xl [&:fullscreen]:max-h-none"
      >
        <DriveImage
          key={photo.id}
          id={photo.id}
          width={SLIDE_WIDTH}
          alt={t('guestPhotos.photoAlt')}
          className="absolute inset-0 h-full w-full animate-fadeIn object-contain"
        />
      </div>
      <button
        type="button"
        onClick={() => void frameRef.current?.requestFullscreen()}
        className="font-cormorant text-sm uppercase tracking-[0.15em] text-[#A89070] hover:text-[#C4714A]"
      >
        {t('guestPhotos.fullscreen')}
      </button>
    </div>
  )
}
