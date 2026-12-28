'use client'

import Link from 'next/link'
import { CornerFloralDecoration, FloatingPetals } from '@/components/FloralDecorations'
import { useTranslation } from '@/locale/I18nContext'

export default function NotFound() {
  const { t } = useTranslation()

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-paper px-6 py-12 text-ink">
      <CornerFloralDecoration position="top-left" className="absolute left-0 top-0 z-10" />
      <CornerFloralDecoration position="top-right" className="absolute right-0 top-0 z-10" />
      <CornerFloralDecoration position="bottom-left" className="absolute bottom-0 left-0 z-10" />
      <CornerFloralDecoration position="bottom-right" className="absolute bottom-0 right-0 z-10" />
      <FloatingPetals count={6} />

      <div className="relative z-20 w-full max-w-2xl space-y-6 text-center">
        <p className="font-cormorant text-sm italic tracking-[0.25em] text-muted">404</p>
        <h1 className="font-vibes text-5xl text-ink sm:text-6xl">{t('notFound.title')}</h1>
        <div className="mx-auto h-[1px] w-16 bg-line" />
        <p className="mx-auto max-w-md font-cormorant text-lg text-ink-soft">{t('notFound.description')}</p>
        <Link
          href="/overview"
          className="inline-block rounded-full bg-accent px-8 py-3.5 font-cormorant text-xs font-semibold uppercase tracking-[0.18em] text-on-accent shadow-md transition-all hover:bg-accent-hover hover:shadow-lg active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          {t('notFound.backHome')}
        </Link>
      </div>
    </main>
  )
}
