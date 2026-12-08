'use client'

import { useState, useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslation } from '@/locale/I18nContext'
import type { Locale } from '@/locale/locales'
import {
  contentRevealDelayMs,
  openDelayMs,
  prefersReducedMotion,
  timelineCssVariables,
  type EnvelopePhase,
} from '@/app/landing/openingTimeline'
import EnvelopeFlaps from './EnvelopeFlaps'
import InvitationCard from './InvitationCard'
import Petals from './Petals'
import styles from './envelope.module.css'

type EnvelopeSceneProps = {
  guestName?: string | null
  /** The language of the guest's invite link, or null without one. */
  inviteLocale?: Locale | null
}

export default function EnvelopeScene({ guestName = null, inviteLocale = null }: EnvelopeSceneProps) {
  const router = useRouter()
  const { setLocale } = useTranslation()
  const [phase, setPhase] = useState<EnvelopePhase>('sealed')
  const [reducedMotion, setReducedMotion] = useState(false)
  const [wordsReady, setWordsReady] = useState(false)
  const scrollerRef = useRef<HTMLDivElement>(null)

  // The server can only draw the envelope in the default language. Its words wait for the first effects, which land
  // in one render with the provider restoring a saved language, so they never flash in the wrong one.
  useEffect(() => {
    setWordsReady(true)
  }, [])

  // Saved like a pick from the menu, so the rest of the site stays in this language and the guest can still switch.
  // A layout effect lands before the first paint and before any tap, so the card never opens in another language.
  useLayoutEffect(() => {
    if (inviteLocale) setLocale(inviteLocale)
  }, [inviteLocale, setLocale])

  const handleOpen = useCallback(() => {
    if (phase !== 'sealed') return
    // Read at the tap, not on render, so the server and the first client render agree.
    setReducedMotion(prefersReducedMotion())
    setPhase('opening')
  }, [phase])

  useEffect(() => {
    if (phase !== 'opening') return
    const timer = window.setTimeout(() => setPhase('open'), openDelayMs(reducedMotion))

    return () => window.clearTimeout(timer)
  }, [phase, reducedMotion])

  // The tapped seal is gone, so keyboard and screen reader users carry on from the card.
  useEffect(() => {
    if (phase === 'open') scrollerRef.current?.focus({ preventScroll: true })
  }, [phase])

  const handleEnterWebsite = useCallback(() => {
    router.push('/overview')
  }, [router])

  const isOpen = phase === 'open'

  return (
    <main className={styles.scene}>
      <div aria-hidden="true" className={styles.backdrop} />

      <div
        className={styles.stage}
        data-phase={phase}
        data-testid="envelope-stage"
        style={timelineCssVariables()}
        onClick={handleOpen}
      >
        {!isOpen && <div aria-hidden="true" className={styles.pocket} />}

        <div className={styles.card}>
          <div
            ref={scrollerRef}
            className={styles.scroller}
            tabIndex={-1}
            inert={!isOpen}
            aria-hidden={isOpen ? undefined : true}
            data-testid="invitation-card"
          >
            <div className={styles.cardContent}>
              <div className="w-full max-w-[360px] md:max-w-[380px]">
                <InvitationCard
                  isVisible={phase !== 'sealed'}
                  revealDelayMs={contentRevealDelayMs(reducedMotion)}
                  guestName={guestName}
                  onEnterWebsite={handleEnterWebsite}
                />
              </div>
            </div>
          </div>
          <div aria-hidden="true" className={styles.bloom} />
          <div aria-hidden="true" className={styles.sheen} />
        </div>

        {!isOpen && <EnvelopeFlaps guestName={guestName} wordsReady={wordsReady} onOpen={handleOpen} />}
        {phase !== 'sealed' && !reducedMotion && <Petals />}
      </div>
    </main>
  )
}
