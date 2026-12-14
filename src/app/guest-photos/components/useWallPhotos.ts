'use client'

import { useEffect, useState } from 'react'
import type { GuestPhoto } from '@/app/guest-photos/usecase'

export const REFRESH_MS = 60_000
const LIST_URL = `${process.env.NEXT_PUBLIC_BASE_URL ?? ''}/api/guest-photos`

const sameIds = (a: readonly GuestPhoto[], b: readonly GuestPhoto[]) => {
  if (a.length !== b.length) return false
  const ids = new Set(a.map((photo) => photo.id))

  return b.every((photo) => ids.has(photo.id))
}

/** The photos one of the list APIs gives, or null when it could not be asked. */
export async function loadPhotoList(url: string): Promise<GuestPhoto[] | null> {
  try {
    const response = await fetch(url, { cache: 'no-store' })

    return response.ok ? (((await response.json()) as { photos?: GuestPhoto[] }).photos ?? []) : null
  } catch {
    return null
  }
}

/**
 * The approved photos in a random order, or null until the first answer. Checks every minute so new photos join a
 * wall left open on a TV; an unchanged list keeps its order, so the slideshow does not jump.
 */
export function useWallPhotos(): GuestPhoto[] | null {
  const [photos, setPhotos] = useState<GuestPhoto[] | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const latest = await loadPhotoList(LIST_URL)
      if (cancelled) return
      setPhotos((current) => {
        if (!latest) return current ?? []
        if (current && sameIds(current, latest)) return current

        return shuffle(latest)
      })
    }
    void load()
    const timer = setInterval(load, REFRESH_MS)

    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  return photos
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }

  return copy
}
