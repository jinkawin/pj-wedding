import type { CSSProperties } from 'react'

/**
 * sealed: waiting for a tap. opening: the seal breaks and the flaps fold back off the card. telling: the card invites
 * the guest and shows the couple's names; from here a tap skips ahead. open: the card's paper grows to fill the screen
 * and fades into the overview page, which is live from this moment. gone: only the page is left.
 */
export type EnvelopePhase = 'sealed' | 'opening' | 'telling' | 'open' | 'gone'

/** Desktops, where the menu sits in the top bar (Tailwind's lg). */
const DESKTOP_QUERY = '(min-width: 1024px)'

/** When each beat starts after the tap, and how long it runs, in milliseconds. */
export const OPENING_TIMELINE = {
  sealCrackMs: 520,
  sideFlapsAt: 380,
  sideFlapsMs: 1700,
  endFlapsAt: 1000,
  endFlapsMs: 1600,
  welcomeAt: 1900,
  /** The flaps have folded out of sight, so the card tells the rest and a tap may skip it. */
  tellingAt: 2750,
  /** A line takes about 1.6s to come into focus; the welcome and the date then each stay 2s or more to be read. */
  welcomeLeavesAt: 5600,
  wreathAt: 6000,
  wreathMs: 2600,
  namesAt: 6300,
  dateAt: 7700,
  openAt: 11500,
} as const

/** With reduced motion the envelope just fades away, so the page is ready almost at once. */
export const REDUCED_MOTION_OPEN_AT = 450

/** How long the paper takes to grow and fade into the overview page. */
export const REVEAL_MS = 1200
export const REDUCED_MOTION_REVEAL_MS = 200

/** The confetti starts once the page shows through the paper. */
export const CONFETTI_AFTER_OPEN_MS = 300

type Step = { phase: EnvelopePhase; afterMs: number }

const STEPS: Partial<Record<EnvelopePhase, Step>> = {
  opening: { phase: 'telling', afterMs: OPENING_TIMELINE.tellingAt },
  telling: { phase: 'open', afterMs: OPENING_TIMELINE.openAt - OPENING_TIMELINE.tellingAt },
  open: { phase: 'gone', afterMs: REVEAL_MS },
}

const REDUCED_MOTION_STEPS: Partial<Record<EnvelopePhase, Step>> = {
  opening: { phase: 'open', afterMs: REDUCED_MOTION_OPEN_AT },
  open: { phase: 'gone', afterMs: REDUCED_MOTION_REVEAL_MS },
}

/** What follows a phase by itself, and when; nothing follows the sealed envelope or the page. */
export const nextStep = (phase: EnvelopePhase, reducedMotion: boolean) =>
  (reducedMotion ? REDUCED_MOTION_STEPS : STEPS)[phase]

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

export const isDesktop = () =>
  typeof window !== 'undefined' && window.matchMedia?.(DESKTOP_QUERY).matches === true

type Size = { width: number; height: number }

/** A little past covering the screen, so the card's torn edges end up outside it. */
const COVER_MARGIN = 1.12

/** How much the envelope has to grow for its card to cover the whole screen. */
export const coverScale = (stage: Size, screen: Size) =>
  Math.max(screen.width / stage.width, screen.height / stage.height) * COVER_MARGIN

const ms = (value: number) => `${value}ms`

/** Hands the timeline to the stylesheets, so the CSS and the timers read the same numbers. */
export const timelineCssVariables = (): CSSProperties =>
  ({
    '--seal-crack-ms': ms(OPENING_TIMELINE.sealCrackMs),
    '--side-at': ms(OPENING_TIMELINE.sideFlapsAt),
    '--side-ms': ms(OPENING_TIMELINE.sideFlapsMs),
    '--ends-at': ms(OPENING_TIMELINE.endFlapsAt),
    '--ends-ms': ms(OPENING_TIMELINE.endFlapsMs),
    '--welcome-leaves-at': ms(OPENING_TIMELINE.welcomeLeavesAt),
    '--wreath-at': ms(OPENING_TIMELINE.wreathAt),
    '--wreath-ms': ms(OPENING_TIMELINE.wreathMs),
    '--reveal-ms': ms(REVEAL_MS),
  }) as CSSProperties
