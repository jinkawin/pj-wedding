import type { CSSProperties } from 'react'

/** sealed: waiting for a tap. opening: the seal breaks and the flaps fold back. open: the card fills the screen. */
export type EnvelopePhase = 'sealed' | 'opening' | 'open'

/** When each beat starts after the tap, and how long it runs, in milliseconds. */
export const OPENING_TIMELINE = {
  sealCrackMs: 480,
  sideFlapsAt: 380,
  sideFlapsMs: 1150,
  endFlapsAt: 950,
  endFlapsMs: 1050,
  cardEmergeAt: 1500,
  cardEmergeMs: 1100,
  petalsAt: 2000,
  /** The flaps are gone and the card takes taps and scrolls. */
  openAt: 2700,
} as const

/** With reduced motion the envelope just fades away, so the card is ready almost at once. */
export const REDUCED_MOTION_OPEN_AT = 450

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

export const openDelayMs = (reducedMotion: boolean) => (reducedMotion ? REDUCED_MOTION_OPEN_AT : OPENING_TIMELINE.openAt)

/** The card's lines start fading in once it has begun to rise; with reduced motion they show at once. */
export const contentRevealDelayMs = (reducedMotion: boolean) => (reducedMotion ? 0 : OPENING_TIMELINE.cardEmergeAt)

const ms = (value: number) => `${value}ms`

/** Hands the timeline to the stylesheet, so the CSS and the timers read the same numbers. */
export const timelineCssVariables = (): CSSProperties =>
  ({
    '--seal-crack-ms': ms(OPENING_TIMELINE.sealCrackMs),
    '--side-at': ms(OPENING_TIMELINE.sideFlapsAt),
    '--side-ms': ms(OPENING_TIMELINE.sideFlapsMs),
    '--ends-at': ms(OPENING_TIMELINE.endFlapsAt),
    '--ends-ms': ms(OPENING_TIMELINE.endFlapsMs),
    '--card-at': ms(OPENING_TIMELINE.cardEmergeAt),
    '--card-ms': ms(OPENING_TIMELINE.cardEmergeMs),
    '--petals-at': ms(OPENING_TIMELINE.petalsAt),
  }) as CSSProperties
