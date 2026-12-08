'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import LanguageSwitcher from '@/components/navigation/LanguageSwitcher'
import { showsNavigation, visibleNavItems } from '@/components/navigation/navItems'
import { useTranslation } from '@/locale/I18nContext'

export default function Navbar({ hiddenPages }: { hiddenPages: readonly string[] }) {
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

        <div className="flex items-center gap-3 sm:gap-5">
          <nav aria-label="Main" className="hidden lg:block">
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
                          ? 'border-b border-[#C4714A] pb-0.5 font-semibold text-[#C4714A]'
                          : 'text-[#5C4033]/70 hover:text-[#3B2A22]'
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
      </div>
    </header>
  )
}
