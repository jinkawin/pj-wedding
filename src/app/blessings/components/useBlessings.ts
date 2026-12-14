'use client'

import { useCallback, useEffect, useState } from 'react'
import { readJustSent, rememberJustSent } from '@/app/blessings/justSent'
import type { Blessing } from '@/app/blessings/usecase'
import { loadPhotoList, REFRESH_MS } from '@/app/guest-photos/components/useWallPhotos'

const LIST_URL = `${process.env.NEXT_PUBLIC_BASE_URL ?? ''}/api/blessings`

/** `previewUrl` is this device's own copy of a blessing it just sent. */
export type WallBlessing = Blessing & { previewUrl?: string }

/**
 * Every blessing, newest first, or null until the first answer. Checks every minute, so others' new blessings appear.
 * The server's list can be a minute old, so the ones this guest just sent are kept on top.
 */
export function useBlessings() {
  const [saved, setSaved] = useState<Blessing[] | null>(null)
  const [justSent, setJustSent] = useState<WallBlessing[]>([])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const latest = await loadPhotoList(LIST_URL)
      if (cancelled) return
      setSaved((current) => latest ?? current ?? [])
      setJustSent((current) => (current.length > 0 ? current : readJustSent()))
    }
    void load()
    const timer = setInterval(load, REFRESH_MS)

    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  const addSent = useCallback((blessing: Blessing, jpeg: Blob) => {
    rememberJustSent(blessing)
    const sent = { ...blessing, previewUrl: URL.createObjectURL(jpeg) }
    setJustSent((current) => [sent, ...current])
  }, [])

  const sentIds = new Set(justSent.map(({ id }) => id))
  const others = (saved ?? []).filter(({ id }) => !sentIds.has(id))
  const blessings: WallBlessing[] | null = saved || justSent.length > 0 ? [...justSent, ...others] : null

  return { blessings, addSent }
}
