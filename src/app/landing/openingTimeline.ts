import type { CSSProperties } from 'react'

/**
 * sealed: waiting for a tap. opening: the seal breaks, the flaps fold back and the card rises out.
 * open: the card is out. On a phone or tablet the card is the overview page, and the envelope fades away over the real
 * one; on a desktop it is the invitation card, which the guest leaves with Enter website.
 */
export type EnvelopePhase = 'sealed' | 'opening' | 'open'

/** page: the overview rises out and takes over (phones and tablets). card: the invitation card rises out (desktops). */
export type EnvelopeMode = 'page' | 'card'

/** Desktops, where the menu sits in the top bar (Tailwind's lg), keep the invitation card and its Enter website. */
export const DESKTOP_QUERY = '(min-width: 1024px)'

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

/** How long the emptied envelope takes to fade off the overview page once the card fills the screen. */
export const REVEAL_FADE_MS = 600
export const REDUCED_MOTION_REVEAL_FADE_MS = 200

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

export const openDelayMs = (reducedMotion: boolean) => (reducedMotion ? REDUCED_MOTION_OPEN_AT : OPENING_TIMELINE.openAt)

/** Read at the tap, like reduced motion, so the server and the first client render agree. */
export const envelopeModeNow = (): EnvelopeMode =>
  typeof window !== 'undefined' && window.matchMedia?.(DESKTOP_QUERY).matches === true ? 'card' : 'page'

/** The invitation card's lines start fading in once it has begun to rise; with reduced motion they show at once. */
export const contentRevealDelayMs = (reducedMotion: boolean) => (reducedMotion ? 0 : OPENING_TIMELINE.cardEmergeAt)

export const revealFadeMs = (reducedMotion: boolean) => (reducedMotion ? REDUCED_MOTION_REVEAL_FADE_MS : REVEAL_FADE_MS)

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
    '--reveal-ms': ms(REVEAL_FADE_MS),
  }) as CSSProperties
