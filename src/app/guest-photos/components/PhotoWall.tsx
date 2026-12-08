'use client'

import { useEffect, useState } from 'react'
import DriveImage from '@/app/guest-photos/components/DriveImage'
import type { GuestPhoto } from '@/app/guest-photos/usecase'
import { useTranslation } from '@/locale/I18nContext'

export const MAX_TILES = 12
export const SWAP_EVERY_MS = 3500

// A small tilt per photo, the same on every render, so the wall looks pinned up by hand.
const tiltOf = (id: string) => ((Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % 7) - 3) * 1.2

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

/** Keeps the tiles whose photo is still approved and fills the rest with photos not on the wall yet. */
export function refillTiles(tiles: readonly string[], photos: readonly GuestPhoto[]): string[] {
  const approved = new Set(photos.map((photo) => photo.id))
  const kept = tiles.filter((id) => approved.has(id))
  const offWall = photos.map((photo) => photo.id).filter((id) => !kept.includes(id))

  return [...kept, ...offWall].slice(0, MAX_TILES)
}

/** Puts one photo that is not on the wall in place of a random tile; the same tiles when every photo is up. */
export function swapOneTile(tiles: readonly string[], photos: readonly GuestPhoto[]): string[] {
  const offWall = photos.filter((photo) => !tiles.includes(photo.id))
  if (offWall.length === 0 || tiles.length === 0) return [...tiles]
  const next = [...tiles]
  next[Math.floor(Math.random() * next.length)] = pickRandom(offWall).id

  return next
}

/** A grid of polaroids; every few seconds one tile changes to a photo that is not on the wall yet. */
export default function PhotoWall({ photos }: { photos: GuestPhoto[] }) {
  const { t } = useTranslation()
  const [tiles, setTiles] = useState<string[]>(() => refillTiles([], photos))

  useEffect(() => {
    setTiles((current) => refillTiles(current, photos))
    if (photos.length <= MAX_TILES) return
    const timer = setInterval(() => setTiles((current) => swapOneTile(current, photos)), SWAP_EVERY_MS)

    return () => clearInterval(timer)
  }, [photos])

  return (
    <ul className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {tiles.map((id, index) => (
        <li
          key={index}
          className="bg-white p-2 pb-6 shadow-md transition-transform duration-700"
          style={{ transform: `rotate(${tiltOf(id)}deg)` }}
        >
          <div className="aspect-square overflow-hidden bg-[#EEE8DC]">
            <DriveImage
              key={id}
              id={id}
              width={600}
              alt={t('guestPhotos.photoAlt')}
              loading="lazy"
              className="h-full w-full animate-fadeIn object-cover"
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
