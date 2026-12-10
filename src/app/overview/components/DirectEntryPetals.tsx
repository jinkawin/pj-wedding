'use client'

import { useEffect, useState } from 'react'
import PetalShower from '@/app/landing/components/PetalShower'
import { envelopeModeNow, prefersReducedMotion } from '@/app/landing/openingTimeline'
import { takeDirectOverviewEntry } from '@/components/navigation/menuHold'

/** Soon after the page shows, so the petals arrive with it rather than after a pause. */
export const DIRECT_ENTRY_PETALS_AT_MS = 400

/**
 * A guest who lands on /overview itself, on a phone or tablet, is greeted as if they had opened the envelope: the
 * petals fall over the card (the menus already wait for a scroll). Only that first view, and not with reduced motion.
 */
export default function DirectEntryPetals() {
  const [isFalling, setIsFalling] = useState(false)

  useEffect(() => {
    if (takeDirectOverviewEntry() && envelopeModeNow() === 'page' && !prefersReducedMotion()) setIsFalling(true)
  }, [])

  return isFalling ? <PetalShower startAtMs={DIRECT_ENTRY_PETALS_AT_MS} /> : null
}
