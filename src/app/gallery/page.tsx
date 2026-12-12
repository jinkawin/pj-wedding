'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import Image from 'next/image'
import { GALLERY_ITEMS, GalleryItem, TIMELINE_YEARS } from '@/data/galleryData'
import { GALLERY_DETAILS, GalleryDetails, localize } from '@/data/galleryDetails'
import { CornerFloralDecoration, FloatingPetals } from '@/components/FloralDecorations'
import { formatMonthYear, formatYear } from '@/libs/monthYearText'
import { useTranslation } from '@/locale/I18nContext'
import type { Locale } from '@/locale/locales'

export default function GalleryPage() {
  const { t, locale } = useTranslation()
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all')
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null)

  const filteredPhotos = useMemo(
    () => (selectedYear === 'all' ? GALLERY_ITEMS : GALLERY_ITEMS.filter((item) => item.year === selectedYear)),
    [selectedYear],
  )

  // Group photos by year for timeline presentation
  const groupedByYear = useMemo(() => {
    const map = new Map<number, GalleryItem[]>()
    filteredPhotos.forEach((item) => {
      const list = map.get(item.year) ?? []
      list.push(item)
      map.set(item.year, list)
    })

    return Array.from(map.entries()).sort(([yearA], [yearB]) => yearA - yearB)
  }, [filteredPhotos])

  // Keyboard controls for Lightbox
  const handleNext = useCallback(() => {
    if (selectedPhotoIndex === null) return
    setSelectedPhotoIndex((prev) => ((prev ?? 0) + 1) % filteredPhotos.length)
  }, [selectedPhotoIndex, filteredPhotos.length])

  const handlePrev = useCallback(() => {
    if (selectedPhotoIndex === null) return
    setSelectedPhotoIndex((prev) => ((prev ?? 0) === 0 ? filteredPhotos.length - 1 : (prev ?? 0) - 1))
  }, [selectedPhotoIndex, filteredPhotos.length])

  const handleClose = useCallback(() => {
    setSelectedPhotoIndex(null)
  }, [])

  useEffect(() => {
    if (selectedPhotoIndex === null) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
      if (e.key === 'ArrowRight') handleNext()
      if (e.key === 'ArrowLeft') handlePrev()
    }

    window.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [selectedPhotoIndex, handleClose, handleNext, handlePrev])

  const activePhoto = selectedPhotoIndex !== null ? filteredPhotos[selectedPhotoIndex] : null
  const activeDate = activePhoto ? formatMonthYear(activePhoto.year, activePhoto.month, locale) : ''
  const activeDetails = activePhoto ? GALLERY_DETAILS[activePhoto.id] : undefined

  const openLightboxForItem = (id: string) => {
    const idx = filteredPhotos.findIndex((p) => p.id === id)
    if (idx !== -1) setSelectedPhotoIndex(idx)
  }

  const selectYear = (year: number | 'all') => {
    setSelectedYear(year)
    setSelectedPhotoIndex(null)
  }

  return (
    <main className="min-h-screen bg-[#FAF7F1] text-[#3B2A22] px-4 sm:px-6 py-8 sm:py-14 relative overflow-hidden">
      {/* Decorative Corner Florals */}
      <CornerFloralDecoration position="top-left" className="absolute top-0 left-0 z-10 w-20 sm:w-24 opacity-40" />
      <CornerFloralDecoration position="top-right" className="absolute top-0 right-0 z-10 w-20 sm:w-24 opacity-40" />
      <CornerFloralDecoration position="bottom-left" className="absolute bottom-0 left-0 z-10 w-20 sm:w-24 opacity-40" />
      <CornerFloralDecoration position="bottom-right" className="absolute bottom-0 right-0 z-10 w-20 sm:w-24 opacity-40" />
      <FloatingPetals count={4} />

      <div className="max-w-5xl mx-auto z-20 relative space-y-8 sm:space-y-12">
        {/* Header Section */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C4714A]/10 text-[#C4714A] text-xs font-cormorant uppercase tracking-[0.2em]">
            <span>✨</span>
            <span>{t('gallery.subtitle')}</span>
          </div>
          <h1 className="font-vibes text-5xl sm:text-6xl md:text-7xl text-[#3B2A22]">{t('gallery.title')}</h1>
          <div className="w-16 h-[1px] bg-[#E0D8C8] mx-auto" />
          <p className="font-cormorant text-base sm:text-lg text-[#5C4033] max-w-xl mx-auto">
            {t('gallery.description')}
          </p>
        </div>

        {/* Year Filter Quick-Jump Bar */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap border-b border-[#E0D8C8] pb-4">
          <button
            onClick={() => selectYear('all')}
            className={`font-cormorant uppercase text-xs tracking-[0.14em] px-3.5 py-1.5 rounded-full transition-all border ${
              selectedYear === 'all'
                ? 'bg-[#3B2A22] text-[#FAF4EB] border-[#3B2A22] shadow-sm font-semibold'
                : 'bg-white/80 text-[#8C7662] border-[#E0D8C8] hover:bg-white hover:text-[#3B2A22]'
            }`}
          >
            {t('gallery.allYears')}
          </button>
          {TIMELINE_YEARS.map((yr) => (
            <button
              key={yr}
              onClick={() => selectYear(yr)}
              className={`font-cormorant text-xs tracking-wider px-3.5 py-1.5 rounded-full transition-all border ${
                selectedYear === yr
                  ? 'bg-[#C4714A] text-[#FAF4EB] border-[#C4714A] shadow-sm font-semibold scale-105'
                  : 'bg-white/80 text-[#8C7662] border-[#E0D8C8] hover:bg-white hover:text-[#3B2A22]'
              }`}
            >
              {formatYear(yr, locale)}
            </button>
          ))}
        </div>

        {/* Chronological Timeline Container */}
        <div className="space-y-12 sm:space-y-16">
          {groupedByYear.map(([year, photos]) => (
            <section key={year} className="relative">
              {/* Year Milestone Header Pin */}
              <div className="flex items-center justify-center mb-8">
                <div className="flex items-center gap-4 w-full">
                  <div className="h-[1px] bg-gradient-to-r from-transparent via-[#E0D8C8] to-[#C4714A]/40 flex-1" />
                  <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white border border-[#E0D8C8] shadow-sm text-[#3B2A22] z-10">
                    <span className="w-2 h-2 rounded-full bg-[#C4714A] animate-pulse" />
                    <span className="font-cormorant font-bold text-2xl text-[#3B2A22] tracking-wider">
                      {formatYear(year, locale)}
                    </span>
                  </div>
                  <div className="h-[1px] bg-gradient-to-r from-[#C4714A]/40 via-[#E0D8C8] to-transparent flex-1" />
                </div>
              </div>

              {/* Vertical Timeline Track */}
              <div className="relative">
                {/* Center line (Desktop) / Left line (Mobile) */}
                <div className="absolute top-0 bottom-0 left-4 md:left-1/2 md:-ml-[1px] w-[2px] bg-[#E0D8C8]" />

                {/* Timeline Photo Cards */}
                <div className="space-y-8 md:space-y-12">
                  {photos.map((photo, pIdx) => {
                    const isEven = pIdx % 2 === 0

                    return (
                      <div key={photo.id} className="relative flex flex-col md:flex-row items-center group">
                        {/* Timeline Node Badge on Center Spine */}
                        <div className="absolute left-4 md:left-1/2 -translate-x-1/2 top-6 z-20 w-8 h-8 rounded-full bg-white border-2 border-[#C4714A] flex items-center justify-center shadow-md group-hover:scale-110 group-hover:bg-[#C4714A] transition-all">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#C4714A] group-hover:bg-white transition-colors" />
                        </div>

                        {/* Desktop Alternating / Mobile Left-Aligned Card */}
                        <div className={`w-full md:w-1/2 pl-12 ${isEven ? 'md:pl-0 md:pr-10 md:mr-auto' : 'md:pl-10 md:ml-auto'}`}>
                          <TimelineCard
                            photo={photo}
                            dateText={formatMonthYear(photo.year, photo.month, locale)}
                            details={GALLERY_DETAILS[photo.id]}
                            locale={locale}
                            altText={t('gallery.photoAlt', { date: formatMonthYear(photo.year, photo.month, locale) })}
                            onSelect={() => openLightboxForItem(photo.id)}
                            align={isEven ? 'right' : 'left'}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {activePhoto && selectedPhotoIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeDate}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={handleClose}
        >
          {/* Modal Close Button */}
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 z-50 text-white/80 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors focus:outline-none"
            aria-label={t('gallery.close')}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Photo Navigation: Previous */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              handlePrev()
            }}
            className="absolute left-3 sm:left-6 z-50 text-white/80 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors focus:outline-none"
            aria-label={t('gallery.prev')}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* Photo Navigation: Next */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleNext()
            }}
            className="absolute right-3 sm:right-6 z-50 text-white/80 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors focus:outline-none"
            aria-label={t('gallery.next')}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Main Lightbox Card */}
          <div
            className="relative max-w-4xl w-full bg-[#FAF7F1] rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="relative w-full max-h-[75vh] bg-black"
              style={{ aspectRatio: `${activePhoto.width} / ${activePhoto.height}` }}
            >
              <Image
                src={activePhoto.src}
                alt={t('gallery.photoAlt', { date: activeDate })}
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-contain"
                priority
              />
            </div>

            <div className="px-5 py-4 border-t border-[#E0D8C8] space-y-1.5">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-cormorant font-bold text-xl sm:text-2xl text-[#3B2A22]">
                  {activeDetails ? localize(activeDetails.title, locale) : activeDate}
                </h2>
                <span className="text-sm font-cormorant text-[#A89070] shrink-0">
                  {t('gallery.photoCount', { current: selectedPhotoIndex + 1, total: filteredPhotos.length })}
                </span>
              </div>
              {activeDetails && (
                <>
                  <p className="font-cormorant text-xs uppercase tracking-[0.14em] text-[#C4714A]">
                    {activeDate} · {localize(activeDetails.location, locale)}
                  </p>
                  <p className="font-cormorant text-base text-[#5C4033]">{localize(activeDetails.story, locale)}</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

interface TimelineCardProps {
  photo: GalleryItem
  dateText: string
  details?: GalleryDetails
  locale: Locale
  altText: string
  onSelect: () => void
  align: 'left' | 'right'
}

function TimelineCard({ photo, dateText, details, locale, altText, onSelect, align }: TimelineCardProps) {
  return (
    <div
      onClick={onSelect}
      className={`group bg-white rounded-2xl overflow-hidden border border-[#E0D8C8] shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer hover:-translate-y-1 ${
        align === 'right' ? 'md:ml-auto md:max-w-md' : 'md:mr-auto md:max-w-md'
      }`}
    >
      {/* Photo at its own shape, so portraits aren't cropped */}
      <div className="relative w-full overflow-hidden bg-[#EAE2D2]" style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
        <Image
          src={photo.src}
          alt={altText}
          fill
          sizes="(max-width: 768px) 90vw, 448px"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>

      <div className="px-4 py-3 sm:px-5 text-left space-y-1">
        {details && (
          <p className="font-cormorant text-xs uppercase tracking-[0.14em] text-[#C4714A]">
            {dateText} · {localize(details.location, locale)}
          </p>
        )}
        <h3 className="font-cormorant font-bold text-xl text-[#3B2A22] group-hover:text-[#C4714A] transition-colors">
          {details ? localize(details.title, locale) : dateText}
        </h3>
        {details && <p className="font-cormorant text-sm text-[#5C4033]">{localize(details.story, locale)}</p>}
      </div>
    </div>
  )
}
