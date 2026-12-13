'use client'

import { useEffect, useState } from 'react'
import ConfettiShower from '@/app/landing/components/ConfettiShower'
import { isDesktop, prefersReducedMotion } from '@/app/landing/openingTimeline'
import { takeDirectOverviewEntry } from '@/components/navigation/menuHold'

/** Soon after the page shows, so the confetti arrives with it rather than after a pause. */
export const DIRECT_ENTRY_CONFETTI_AT_MS = 400

/**
 * A guest who lands on /overview itself, on a phone or tablet, is greeted as if they had opened the envelope: the
 * confetti falls over the card (the menus already wait for a scroll). Only that first view, and not with reduced motion.
 */
export default function DirectEntryConfetti() {
  const [isFalling, setIsFalling] = useState(false)

  useEffect(() => {
    if (takeDirectOverviewEntry() && !isDesktop() && !prefersReducedMotion()) setIsFalling(true)
  }, [])

  return isFalling ? <ConfettiShower startAtMs={DIRECT_ENTRY_CONFETTI_AT_MS} /> : null
}
