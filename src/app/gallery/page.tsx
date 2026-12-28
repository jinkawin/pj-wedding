'use client'

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Image from 'next/image'
import Icon from '@/components/Icon'
import { GALLERY_ITEMS, GalleryItem, TIMELINE_YEARS } from '@/data/galleryData'
import { GALLERY_DETAILS, GalleryDetails, localize } from '@/data/galleryDetails'
import { CornerFloralDecoration, FloatingPetals } from '@/components/FloralDecorations'
import { formatMonthYear, formatYear } from '@/libs/monthYearText'
import { useTranslation } from '@/locale/I18nContext'
import type { Locale } from '@/locale/locales'

const SWIPE_THRESHOLD_PX = 50

export default function GalleryPage() {
  const { t, locale } = useTranslation()
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all')
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null)

  const filteredPhotos = useMemo(
    () => (selectedYear === 'all' ? GALLERY_ITEMS : GALLERY_ITEMS.filter((item) => item.year === selectedYear)),
    [selectedYear],
  )

  const groupedByYear = useMemo(() => {
    const map = new Map<number, GalleryItem[]>()
    filteredPhotos.forEach((item) => {
      const list = map.get(item.year) ?? []
      list.push(item)
      map.set(item.year, list)
    })

    return Array.from(map.entries()).sort(([yearA], [yearB]) => yearA - yearB)
  }, [filteredPhotos])

  const handleNext = useCallback(() => {
    setSelectedPhotoIndex((prev) => (prev === null ? null : (prev + 1) % filteredPhotos.length))
  }, [filteredPhotos.length])

  const handlePrev = useCallback(() => {
    setSelectedPhotoIndex((prev) => (prev === null ? null : prev === 0 ? filteredPhotos.length - 1 : prev - 1))
  }, [filteredPhotos.length])

  const handleClose = useCallback(() => {
    setSelectedPhotoIndex(null)
  }, [])

  const activePhoto = selectedPhotoIndex !== null ? filteredPhotos[selectedPhotoIndex] : null

  const openLightboxForItem = (id: string) => {
    const idx = filteredPhotos.findIndex((p) => p.id === id)
    if (idx !== -1) setSelectedPhotoIndex(idx)
  }

  const selectYear = (year: number | 'all') => {
    setSelectedYear(year)
    setSelectedPhotoIndex(null)
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-paper px-4 py-8 text-ink sm:px-6 sm:py-14">
      <CornerFloralDecoration position="top-left" className="absolute left-0 top-0 z-10 w-20 opacity-40 sm:w-24" />
      <CornerFloralDecoration position="top-right" className="absolute right-0 top-0 z-10 w-20 opacity-40 sm:w-24" />
      <CornerFloralDecoration position="bottom-left" className="absolute bottom-0 left-0 z-10 w-20 opacity-40 sm:w-24" />
      <CornerFloralDecoration position="bottom-right" className="absolute bottom-0 right-0 z-10 w-20 opacity-40 sm:w-24" />
      <FloatingPetals count={4} />

      <div className="relative z-20 mx-auto max-w-5xl space-y-8 sm:space-y-12">
        {/* Header Section */}
        <div className="space-y-3 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent/10 px-3 py-1 font-cormorant text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            <Icon name="sparkles" className="h-3.5 w-3.5" />
            <span>{t('gallery.subtitle')}</span>
          </div>
          <h1 className="font-vibes text-5xl text-ink sm:text-6xl md:text-7xl">{t('gallery.title')}</h1>
          <div className="mx-auto h-[1px] w-16 bg-line" />
          <p className="mx-auto max-w-xl font-cormorant text-base text-ink-soft sm:text-lg">
            {t('gallery.description')}
          </p>
        </div>

        {/* Year Filter Quick-Jump Bar */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 border-b border-line pb-4 sm:gap-2">
          <button
            type="button"
            onClick={() => selectYear('all')}
            aria-pressed={selectedYear === 'all'}
            className={`rounded-full border px-3.5 py-1.5 font-cormorant text-xs uppercase tracking-[0.14em] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              selectedYear === 'all'
                ? 'border-ink bg-ink font-semibold text-on-accent shadow-sm'
                : 'border-line bg-white/85 text-ink-soft hover:bg-white hover:text-ink'
            }`}
          >
            {t('gallery.allYears')}
          </button>
          {TIMELINE_YEARS.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => selectYear(yr)}
              aria-pressed={selectedYear === yr}
              className={`rounded-full border px-3.5 py-1.5 font-cormorant text-xs tracking-wider transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                selectedYear === yr
                  ? 'scale-105 border-accent bg-accent font-semibold text-on-accent shadow-sm'
                  : 'border-line bg-white/85 text-ink-soft hover:bg-white hover:text-ink'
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
              <div className="mb-8 flex items-center justify-center">
                <div className="flex w-full items-center gap-4">
                  <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-line to-accent/40" />
                  <div className="z-10 inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-2 text-ink shadow-sm">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-accent" aria-hidden="true" />
                    <span className="font-cormorant text-2xl font-bold tracking-wider text-ink">
                      {formatYear(year, locale)}
                    </span>
                  </div>
                  <div className="h-[1px] flex-1 bg-gradient-to-r from-accent/40 via-line to-transparent" />
                </div>
              </div>

              {/* Vertical Timeline Track */}
              <div className="relative">
                <div className="absolute bottom-0 left-4 top-0 w-[2px] bg-line md:left-1/2 md:-ml-[1px]" />

                <div className="space-y-8 md:space-y-12">
                  {photos.map((photo, pIdx) => {
                    const isEven = pIdx % 2 === 0

                    return (
                      <div key={photo.id} className="group relative flex flex-col items-center md:flex-row">
                        <div
                          aria-hidden="true"
                          className="absolute left-4 top-6 z-20 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border-2 border-accent bg-white shadow-md transition-all group-hover:scale-110 group-hover:bg-accent md:left-1/2"
                        >
                          <span className="h-2.5 w-2.5 rounded-full bg-accent transition-colors group-hover:bg-white" />
                        </div>

                        <div className={`w-full pl-12 md:w-1/2 ${isEven ? 'md:mr-auto md:pl-0 md:pr-10' : 'md:ml-auto md:pl-10'}`}>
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

      {activePhoto && selectedPhotoIndex !== null && (
        <GalleryLightbox
          photo={activePhoto}
          index={selectedPhotoIndex}
          total={filteredPhotos.length}
          locale={locale}
          onClose={handleClose}
          onPrev={handlePrev}
          onNext={handleNext}
        />
      )}
    </main>
  )
}

function keepFocusInside(event: KeyboardEvent, container: HTMLElement | null) {
  const focusable = container?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
  if (!focusable || focusable.length === 0) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

type GalleryLightboxProps = {
  photo: GalleryItem
  index: number
  total: number
  locale: Locale
  onClose: () => void
  onPrev: () => void
  onNext: () => void
}

function GalleryLightbox({ photo, index, total, locale, onClose, onPrev, onNext }: GalleryLightboxProps) {
  const { t } = useTranslation()
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const dateText = formatMonthYear(photo.year, photo.month, locale)
  const details = GALLERY_DETAILS[photo.id]

  // Mount once per open: save/restore opener focus and lock background scroll.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      opener?.focus()
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onNext()
      if (e.key === 'ArrowLeft') onPrev()
      if (e.key === 'Tab') keepFocusInside(e, dialogRef.current)
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, onNext, onPrev])

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current
    const touch = e.changedTouches[0]
    touchStartRef.current = null
    if (!start || !touch) return
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) onNext()
      else onPrev()
    }
  }

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={dateText}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <button
        ref={closeButtonRef}
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-50 rounded-full bg-white/10 p-2.5 text-white/90 transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        aria-label={t('gallery.close')}
      >
        <Icon name="close" className="h-6 w-6" />
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onPrev()
        }}
        className="absolute left-3 z-50 rounded-full bg-white/10 p-3 text-white/90 transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-6"
        aria-label={t('gallery.prev')}
      >
        <Icon name="chevron" className="h-6 w-6 rotate-180" />
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onNext()
        }}
        className="absolute right-3 z-50 rounded-full bg-white/10 p-3 text-white/90 transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-6"
        aria-label={t('gallery.next')}
      >
        <Icon name="chevron" className="h-6 w-6" />
      </button>

      <div
        className="relative flex w-full max-w-4xl touch-pan-y flex-col overflow-hidden rounded-2xl bg-paper shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="relative max-h-[75vh] w-full bg-black"
          style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
        >
          <Image
            src={photo.src}
            alt={t('gallery.photoAlt', { date: dateText })}
            fill
            sizes="(max-width: 896px) 100vw, 896px"
            className="object-contain"
            priority
          />
        </div>

        <div className="space-y-1.5 border-t border-line px-5 py-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-cormorant text-xl font-bold text-ink sm:text-2xl">
              {details ? localize(details.title, locale) : dateText}
            </h2>
            <span className="shrink-0 font-cormorant text-sm text-muted">
              {t('gallery.photoCount', { current: index + 1, total })}
            </span>
          </div>
          {details && (
            <>
              <p className="font-cormorant text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                {dateText} · {localize(details.location, locale)}
              </p>
              <p className="font-cormorant text-base text-ink-soft">{localize(details.story, locale)}</p>
            </>
          )}
        </div>
      </div>
    </div>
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
    <article
      className={`group relative overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2 ${
        align === 'right' ? 'md:ml-auto md:max-w-md' : 'md:mr-auto md:max-w-md'
      }`}
    >
      <div className="relative w-full overflow-hidden bg-[#EAE2D2]" style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
        <Image
          src={photo.src}
          alt={altText}
          fill
          sizes="(max-width: 768px) 90vw, 448px"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>

      <div className="space-y-1 px-4 py-3 text-left sm:px-5">
        {details && (
          <p className="font-cormorant text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            {dateText} · {localize(details.location, locale)}
          </p>
        )}
        <h3 className="font-cormorant text-xl font-bold text-ink transition-colors group-hover:text-accent">
          <button
            type="button"
            onClick={onSelect}
            className="text-left focus:outline-none after:absolute after:inset-0 after:content-['']"
          >
            {details ? localize(details.title, locale) : dateText}
          </button>
        </h3>
        {details && <p className="font-cormorant text-sm text-ink-soft">{localize(details.story, locale)}</p>}
      </div>
    </article>
  )
}
