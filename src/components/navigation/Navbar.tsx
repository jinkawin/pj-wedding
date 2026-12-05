'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import LanguageSwitcher from '@/components/navigation/LanguageSwitcher'
import { NAV_ITEMS, showsNavigation } from '@/components/navigation/navItems'
import { useTranslation } from '@/locale/I18nContext'

export default function Navbar() {
  const pathname = usePathname()
  const { t } = useTranslation()

  if (!showsNavigation(pathname)) return null

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md sm:px-6">
      <div className="mx-auto flex min-h-[64px] max-w-6xl items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex min-h-[48px] items-center whitespace-nowrap font-vibes text-title leading-none text-ink transition-opacity hover:opacity-80"
        >
          P &amp; J
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1 xl:gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex min-h-[48px] items-center whitespace-nowrap rounded-full px-3 text-caption transition-colors ${
                      isActive ? 'bg-accent/10 font-semibold text-accent' : 'text-ink-soft hover:text-ink'
                    }`}
                  >
                    {t(item.key)}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <LanguageSwitcher />
      </div>
    </header>
  )
}
