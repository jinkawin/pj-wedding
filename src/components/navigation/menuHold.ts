import { useEffect, useSyncExternalStore } from 'react'
import { OVERVIEW_PATH, showsNavigation } from '@/components/navigation/navItems'

/**
 * Keeps the top bar and the bottom menu tucked away while the guest has just entered the site, so they first see only
 * the overview card: as it comes out of the envelope, or when a page load lands on /overview itself. Both come in
 * together once the guest scrolls down, and then stay. Desktops always show their top bar (the menus hide only below
 * Tailwind's lg). Lives for this page load only.
 */
const landedOnOverview = typeof window !== 'undefined' && window.location.pathname === OVERVIEW_PATH
let held = landedOnOverview
let directEntryTaken = false
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((listener) => listener())

export function holdMenusUntilScroll() {
  if (held) return
  held = true
  emit()
}

export function releaseMenus() {
  if (!held) return
  held = false
  emit()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

/**
 * Whether the menus wait for a scroll. The server renders every page as a fresh load, so it holds them exactly when
 * the page is the overview, which is also what the browser starts with on that load.
 */
export const useMenusHeld = (pathname: string) =>
  useSyncExternalStore(
    subscribe,
    () => held,
    () => pathname === OVERVIEW_PATH,
  )

/** True once, for the overview a page load landed on, so only that first view greets the guest like the envelope. */
export function takeDirectOverviewEntry() {
  if (!landedOnOverview || directEntryTaken) return false
  directEntryTaken = true

  return true
}

/** How far the guest scrolls the overview before the held-back menus come in. */
export const REVEAL_AFTER_SCROLL_PX = 24

/**
 * A page too short to scroll that far would never show the menus, so they show at once. Measured on the body: while
 * the envelope still locks scrolling, the root's scroll height is only the screen's.
 */
const cannotScrollFarEnough = () =>
  document.body.getBoundingClientRect().height - window.innerHeight < REVEAL_AFTER_SCROLL_PX

/**
 * While the menus are held, lets them in on the first scroll down. Leaving the overview lets them in too, so no other
 * page ever starts without them. Each menu calls it, so either one works on its own; releasing twice does nothing.
 */
export function useReleaseHeldMenus(pathname: string) {
  const isHeld = useMenusHeld(pathname)

  useEffect(() => {
    if (!isHeld || !showsNavigation(pathname)) return
    if (pathname !== OVERVIEW_PATH) {
      releaseMenus()

      return
    }

    const check = () => {
      if (window.scrollY >= REVEAL_AFTER_SCROLL_PX || cannotScrollFarEnough()) releaseMenus()
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)

    return () => {
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [isHeld, pathname])

  return isHeld
}
