'use client'

import { useLayoutEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MuteButton } from '@/components/BackgroundMusic'
import LanguageSwitcher from '@/components/navigation/LanguageSwitcher'
import { releaseMenus, useReleaseHeldMenus } from '@/components/navigation/menuHold'
import { OVERVIEW_PATH, showsNavigation, visibleNavItems } from '@/components/navigation/navItems'
import { useTranslation } from '@/locale/I18nContext'

/** Below Tailwind's lg, where a held bar leaves the page; desktops always keep theirs. */
const HOLDS_BAR_QUERY = '(max-width: 1023.98px)'

/**
 * A held bar floats out of the page, so the overview starts at the very top. Coming in, it takes its place above the
 * page again; scrolling on by its height keeps what the guest is reading where it was.
 */
function useKeepPageStillWhenBarReturns(isHeld: boolean) {
  const headerRef = useRef<HTMLElement>(null)
  const wasHeld = useRef(isHeld)

  useLayoutEffect(() => {
    const returned = wasHeld.current && !isHeld
    wasHeld.current = isHeld
    const header = headerRef.current
    if (!returned || !header || window.scrollY === 0 || !window.matchMedia(HOLDS_BAR_QUERY).matches) return

    window.scrollBy(0, header.offsetHeight)
  }, [isHeld])

  return headerRef
}

export default function Navbar({ hiddenPages }: { hiddenPages: readonly string[] }) {
  const pathname = usePathname()
  const { t } = useTranslation()
  const isHeld = useReleaseHeldMenus(pathname)
  const headerRef = useKeepPageStillWhenBarReturns(isHeld)

  if (!showsNavigation(pathname)) return null

  return (
    // Held back on a phone or tablet, the header chrome and brand hide so the overview card starts at the top,
    // while mute and language stay reachable in the corner. Tabbing into the brand or nav brings the bar back.
    <header
      ref={headerRef}
      data-held={isHeld ? '' : undefined}
      className={`sticky top-0 z-50 border-b border-line bg-paper/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md transition-[transform,opacity] duration-500 ease-out motion-reduce:duration-200 sm:px-6 ${
        isHeld
          ? 'max-lg:pointer-events-none max-lg:fixed max-lg:inset-x-0 max-lg:top-0 max-lg:border-transparent max-lg:bg-transparent max-lg:backdrop-blur-none'
          : ''
      }`}
    >
      <div className="mx-auto flex min-h-[64px] max-w-6xl items-center justify-between gap-4">
        <Link
          href={OVERVIEW_PATH}
          onFocus={releaseMenus}
          className={`inline-flex min-h-[48px] items-center whitespace-nowrap font-vibes text-title leading-none text-ink transition-[transform,opacity] duration-500 ease-out hover:opacity-80 motion-reduce:duration-200 ${
            isHeld ? 'max-lg:-translate-y-[200%] max-lg:opacity-0 motion-reduce:max-lg:translate-y-0' : ''
          }`}
        >
          P &amp; J
        </Link>

        <div className="flex items-center gap-3 sm:gap-5">
          <nav aria-label="Main" onFocus={releaseMenus} className="hidden lg:block">
            <ul className="flex items-center gap-3 xl:gap-5">
              {visibleNavItems(hiddenPages).all.map((item) => {
                const isActive = pathname === item.href

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={`whitespace-nowrap font-cormorant text-xs uppercase tracking-[0.14em] transition-colors ${
                        isActive
                          ? 'border-b border-accent pb-0.5 font-semibold text-accent'
                          : 'text-ink-soft hover:text-ink'
                      }`}
                    >
                      {t(item.key)}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2 max-lg:pointer-events-auto">
            <MuteButton />
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    </header>
  )
}
