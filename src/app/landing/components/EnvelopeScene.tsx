'use client'

import { useState, useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { MuteButton } from '@/components/BackgroundMusic'
import { holdMenusUntilScroll } from '@/components/navigation/menuHold'
import { OVERVIEW_PATH } from '@/components/navigation/navItems'
import { useTranslation } from '@/locale/I18nContext'
import type { Locale } from '@/locale/locales'
import {
  CONFETTI_AFTER_OPEN_MS,
  coverScale,
  nextStep,
  prefersReducedMotion,
  timelineCssVariables,
  type EnvelopePhase,
} from '@/app/landing/openingTimeline'
import EnvelopeFlaps from './EnvelopeFlaps'
import OpeningCard from './OpeningCard'
import ConfettiShower from './ConfettiShower'
import styles from './envelope.module.css'

type EnvelopeSceneProps = {
  guestName?: string | null
  /** The language of the guest's invite link, or null without one. */
  inviteLocale?: Locale | null
  /** The overview page: it lies under the envelope, and the card fades into it. */
  children: ReactNode
}

/**
 * The sealed envelope over the overview page. Breaking the seal switches the address to /overview and folds the flaps
 * away; the card inside invites the guest and shows the couple's names, then its paper grows to fill the screen and
 * fades into the page underneath, which takes over.
 */
export default function EnvelopeScene({ guestName = null, inviteLocale = null, children }: EnvelopeSceneProps) {
  const { t, setLocale } = useTranslation()
  const pathname = usePathname()
  // Coming back to this history entry after the address became /overview: the guest has opened it already.
  const [phase, setPhase] = useState<EnvelopePhase>(() => (pathname === OVERVIEW_PATH ? 'gone' : 'sealed'))
  const [confettiFalls, setConfettiFalls] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [cover, setCover] = useState(1)
  const [wordsReady, setWordsReady] = useState(false)
  const pageRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const skipRef = useRef<HTMLButtonElement>(null)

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

  const handleTap = useCallback(() => {
    if (phase === 'telling') setPhase('open')
    if (phase !== 'sealed') return

    // Read at the tap, not on render, so the server and the first client render agree.
    setReducedMotion(prefersReducedMotion())
    if (stageRef.current) {
      setCover(coverScale(stageRef.current.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }))
    }
    setPhase('opening')

    holdMenusUntilScroll()
    window.scrollTo(0, 0)
    // The menus join the page under the envelope now, so it is complete when it shows. Replaced, not pushed: going
    // back should leave the site, not reseal the envelope.
    window.history.replaceState(null, '', OVERVIEW_PATH)
  }, [phase])

  useEffect(() => {
    const step = nextStep(phase, reducedMotion)
    if (!step) return
    const timer = window.setTimeout(() => setPhase(step.phase), step.afterMs)

    return () => window.clearTimeout(timer)
  }, [phase, reducedMotion])

  // What the guest was on goes away twice, so keyboard and screen reader users are carried along: from the seal to
  // the skip button, then to the page.
  useEffect(() => {
    if (phase === 'telling') skipRef.current?.focus({ preventScroll: true })
    if (phase !== 'open') return
    pageRef.current?.focus({ preventScroll: true })
    setConfettiFalls(!reducedMotion)
  }, [phase, reducedMotion])

  const handleSkip = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    handleTap()
  }

  const isPageLive = phase === 'open' || phase === 'gone'
  const isFlapped = phase === 'sealed' || phase === 'opening'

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

      {phase !== 'gone' && (
        <div
          className={styles.scene}
          data-phase={phase}
          style={{ ...timelineCssVariables(), '--cover': cover } as CSSProperties}
        >
          <MuteButton variant="envelope" className={styles.muteButton} />
          <div ref={stageRef} className={styles.stage} data-phase={phase} data-testid="envelope-stage" onClick={handleTap}>
            <OpeningCard guestName={guestName} isTelling={phase !== 'sealed' && !reducedMotion} />
            {isFlapped && <EnvelopeFlaps wordsReady={wordsReady} onTap={handleTap} />}
            {phase === 'telling' && (
              <button ref={skipRef} type="button" className={`${styles.skipButton} font-cormorant`} onClick={handleSkip}>
                {t('invitation.tapToSkip')}
              </button>
            )}
          </div>
        </div>
      )}

      {confettiFalls && <ConfettiShower startAtMs={CONFETTI_AFTER_OPEN_MS} />}
    </>
  )
}
