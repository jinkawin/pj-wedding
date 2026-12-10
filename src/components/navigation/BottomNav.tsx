'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Icon, { type IconName } from '@/components/Icon'
import { releaseMenus, useReleaseHeldMenus } from '@/components/navigation/menuHold'
import { showsNavigation, visibleNavItems, type NavItem } from '@/components/navigation/navItems'
import { useTranslation } from '@/locale/I18nContext'
import type { Locale } from '@/locale/locales'

// Cormorant has no Thai or Lao glyphs, and their fallback fonts are too wide for five tabs on a 375px phone at the
// body size, so those locales use the smaller size. Devanagari fits at the body size.
const SMALL_TAB_TEXT_LOCALES: ReadonlySet<Locale> = new Set(['th', 'lo'])

const tabClassName = (isActive: boolean, locale: Locale) =>
  `bottom-tab flex min-h-[64px] w-full flex-col items-center justify-center gap-0.5 px-0.5 pb-1.5 pt-2 font-cormorant leading-tight whitespace-nowrap transition-colors ${
    SMALL_TAB_TEXT_LOCALES.has(locale) ? 'text-caption' : 'text-body'
  } ${isActive ? 'font-semibold text-accent' : 'text-ink-soft'}`

function TabIcon({ icon, isActive }: { icon: IconName; isActive: boolean }) {
  return (
    <span
      className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${isActive ? 'bg-accent/15' : ''}`}
    >
      <Icon name={icon} className="h-6 w-6" />
    </span>
  )
}

export default function BottomNav({ hiddenPages }: { hiddenPages: readonly string[] }) {
  const pathname = usePathname()
  const { t, locale } = useTranslation()
  const [moreOpenedOn, setMoreOpenedOn] = useState<string | null>(null)
  const closeMore = useCallback(() => setMoreOpenedOn(null), [])
  const isHeld = useReleaseHeldMenus(pathname)

  if (!showsNavigation(pathname)) return null

  const { primary, more } = visibleNavItems(hiddenPages)
  const hasMore = more.length > 0
  const isMoreOpen = hasMore && moreOpenedOn === pathname
  const isMoreActive = more.some((item) => item.href === pathname)
  const tabCount = primary.length + (hasMore ? 1 : 0)

  return (
    <>
      <div aria-hidden="true" className="h-[calc(5rem+env(safe-area-inset-bottom))] lg:hidden" />
      {/* Held back, it is only moved out of sight: screen readers still find it, and tabbing into it brings it in. */}
      <nav
        aria-label="Main"
        data-held={isHeld ? '' : undefined}
        onFocus={releaseMenus}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(59,42,34,0.06)] backdrop-blur-md transition-[transform,opacity] duration-500 ease-out motion-reduce:duration-200 lg:hidden ${
          isHeld ? 'pointer-events-none translate-y-full opacity-0 motion-reduce:translate-y-0' : ''
        }`}
      >
        <ul className="mx-auto grid max-w-lg" style={{ gridTemplateColumns: `repeat(${tabCount}, minmax(0, 1fr))` }}>
          {primary.map((item) => {
            const isActive = pathname === item.href

            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={isActive ? 'page' : undefined} className={tabClassName(isActive, locale)}>
                  <TabIcon icon={item.icon} isActive={isActive} />
                  <span>{t(item.key)}</span>
                </Link>
              </li>
            )
          })}
          {hasMore && (
            <li>
              <button
                type="button"
                onClick={() => setMoreOpenedOn(pathname)}
                aria-haspopup="dialog"
                aria-expanded={isMoreOpen}
                className={tabClassName(isMoreActive, locale)}
              >
                <TabIcon icon="more" isActive={isMoreActive} />
                <span>{t('nav.more')}</span>
              </button>
            </li>
          )}
        </ul>
      </nav>
      {isMoreOpen && <MoreSheet items={more} pathname={pathname} onClose={closeMore} />}
    </>
  )
}

function keepFocusInside(event: KeyboardEvent, container: HTMLElement | null) {
  const focusable = container?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
  if (!focusable || focusable.length === 0) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function MoreSheet({ items, pathname, onClose }: { items: NavItem[]; pathname: string; onClose: () => void }) {
  const { t } = useTranslation()
  const sheetRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'Tab') keepFocusInside(event, sheetRef.current)
    }
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      opener?.focus()
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 animate-fadeIn bg-ink/50" />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="more-sheet-title"
        className="absolute inset-x-0 bottom-0 animate-sheetUp rounded-t-3xl bg-paper px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2 shadow-2xl"
      >
        <div aria-hidden="true" className="mx-auto mb-1 h-1.5 w-12 rounded-full bg-line" />
        <div className="flex items-center justify-between gap-4 pl-2">
          <h2 id="more-sheet-title" className="font-cormorant text-title font-semibold text-ink">
            {t('nav.more')}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-4 font-cormorant text-lead text-ink-soft hover:bg-line/50"
          >
            <Icon name="close" className="h-5 w-5" />
            {t('nav.close')}
          </button>
        </div>
        <ul className="mt-1 divide-y divide-line">
          {items.map((item) => {
            const isActive = pathname === item.href

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onClose}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[64px] items-center gap-4 rounded-2xl px-2 font-cormorant text-lead ${
                    isActive ? 'font-semibold text-accent' : 'text-ink'
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                    <Icon name={item.icon} className="h-6 w-6" />
                  </span>
                  <span className="flex-1">{t(item.key)}</span>
                  <Icon name="chevron" className="h-5 w-5 text-muted" />
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
