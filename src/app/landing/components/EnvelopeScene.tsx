'use client'

import { useState, useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Navbar from '@/components/navigation/Navbar'
import { holdMenusUntilScroll } from '@/components/navigation/menuHold'
import { OVERVIEW_PATH } from '@/components/navigation/navItems'
import { useTranslation } from '@/locale/I18nContext'
import type { Locale } from '@/locale/locales'
import {
  OPENING_TIMELINE,
  contentRevealDelayMs,
  envelopeModeNow,
  openDelayMs,
  prefersReducedMotion,
  revealFadeMs,
  timelineCssVariables,
  type EnvelopeMode,
  type EnvelopePhase,
} from '@/app/landing/openingTimeline'
import EnvelopeFlaps from './EnvelopeFlaps'
import InvitationCard from './InvitationCard'
import PetalShower from './PetalShower'
import Petals, { PETALS_RUN_MS } from './Petals'
import styles from './envelope.module.css'

type EnvelopeSceneProps = {
  guestName?: string | null
  /** The language of the guest's invite link, or null without one. */
  inviteLocale?: Locale | null
  /** Pages hidden by their flags, for the menu bar drawn on the card. */
  hiddenPages?: readonly string[]
  /** The overview page: it lies under the envelope and rises out of it as the card. */
  children: ReactNode
}

/**
 * The sealed envelope over the overview page. On a phone or tablet, breaking the seal switches the address to
 * /overview, folds the flaps away and lifts a copy of the page out as the card; once the card fills the screen the
 * envelope fades off the real page underneath, which then takes over. On a desktop the invitation card rises out
 * instead, and its Enter website button leads to the overview.
 */
export default function EnvelopeScene({
  guestName = null,
  inviteLocale = null,
  hiddenPages = [],
  children,
}: EnvelopeSceneProps) {
  const router = useRouter()
  const { setLocale } = useTranslation()
  const pathname = usePathname()
  // Coming back to this history entry after the address became /overview: the guest has opened it already.
  const [alreadyOpened] = useState(() => pathname === OVERVIEW_PATH)
  const [phase, setPhase] = useState<EnvelopePhase>('sealed')
  const [mode, setMode] = useState<EnvelopeMode>('page')
  const [envelopeGone, setEnvelopeGone] = useState(alreadyOpened)
  const [petalsFalling, setPetalsFalling] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [wordsReady, setWordsReady] = useState(false)
  const pageRef = useRef<HTMLDivElement>(null)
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
    const reduce = prefersReducedMotion()
    const nextMode = envelopeModeNow()
    setReducedMotion(reduce)
    setPetalsFalling(!reduce)
    setMode(nextMode)
    setPhase('opening')
    if (nextMode === 'card') return

    holdMenusUntilScroll()
    window.scrollTo(0, 0)
    // The top menu bar joins the page under the envelope now, so the card that rises shows it too. Replaced, not
    // pushed: going back should leave the site, not reseal the envelope.
    window.history.replaceState(null, '', OVERVIEW_PATH)
  }, [phase])

  useEffect(() => {
    if (phase !== 'opening') return
    const timer = window.setTimeout(() => setPhase('open'), openDelayMs(reducedMotion))

    return () => window.clearTimeout(timer)
  }, [phase, reducedMotion])

  // The tapped seal is gone, so keyboard and screen reader users carry on from the invitation card.
  useEffect(() => {
    if (phase === 'open' && mode === 'card') scrollerRef.current?.focus({ preventScroll: true })
  }, [phase, mode])

  // The overview card fills the screen and matches the page under it, so the envelope can fade away and hand over.
  useEffect(() => {
    if (phase !== 'open' || mode !== 'page') return
    pageRef.current?.focus({ preventScroll: true })
    const timer = window.setTimeout(() => setEnvelopeGone(true), revealFadeMs(reducedMotion))

    return () => window.clearTimeout(timer)
  }, [phase, mode, reducedMotion])

  // Inside the envelope on a desktop; on a phone they outlive it and drift on over the page until the last one lands.
  useEffect(() => {
    if (!petalsFalling) return
    const timer = window.setTimeout(() => setPetalsFalling(false), OPENING_TIMELINE.petalsAt + PETALS_RUN_MS)

    return () => window.clearTimeout(timer)
  }, [petalsFalling])

  const handleEnterWebsite = useCallback(() => {
    router.push(OVERVIEW_PATH)
  }, [router])

  const isOpen = phase === 'open'
  const isPageLive = (isOpen && mode === 'page') || alreadyOpened

  return (
    <>
      <div
        ref={pageRef}
        className="outline-none"
        tabIndex={-1}
        inert={!isPageLive}
        aria-hidden={isPageLive ? undefined : true}
        data-testid="overview-under-envelope"
      >
        {children}
      </div>

      {!envelopeGone && (
        <div
          className={styles.scene}
          data-phase={phase}
          data-mode={mode}
          style={timelineCssVariables()}
        >
          <div aria-hidden="true" className={styles.backdrop} />

          <div className={styles.stage} data-phase={phase} data-testid="envelope-stage" onClick={handleOpen}>
            {!isOpen && <div aria-hidden="true" className={styles.pocket} />}

            <div className={styles.card}>
              {mode === 'card' ? (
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
              ) : (
                // A picture of the page for the card, never the page itself: the real one waits underneath.
                <div className={styles.cardPage} inert aria-hidden="true" data-testid="invitation-card">
                  {phase !== 'sealed' && (
                    <>
                      <Navbar hiddenPages={hiddenPages} />
                      {children}
                    </>
                  )}
                </div>
              )}
              <div aria-hidden="true" className={styles.bloom} />
              <div aria-hidden="true" className={styles.sheen} />
            </div>

            {!isOpen && <EnvelopeFlaps guestName={guestName} wordsReady={wordsReady} onOpen={handleOpen} />}
            {petalsFalling && mode === 'card' && <Petals />}
          </div>
        </div>
      )}

      {petalsFalling && mode === 'page' && <PetalShower startAtMs={OPENING_TIMELINE.petalsAt} />}
    </>
  )
}
