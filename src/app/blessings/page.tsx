'use client'

import BlessingPad from '@/app/blessings/components/BlessingPad'
import BlessingWall from '@/app/blessings/components/BlessingWall'
import { useBlessings } from '@/app/blessings/components/useBlessings'
import { useTranslation } from '@/locale/I18nContext'

export default function BlessingsPage() {
  const { t } = useTranslation()
  const { blessings, addSent } = useBlessings()

  return (
    <main className="relative flex min-h-screen flex-col items-center bg-paper px-4 py-10 text-ink sm:px-6">
      <div className="mb-8 w-full max-w-3xl space-y-4 text-center">
        <p className="font-cormorant text-caption uppercase italic tracking-[0.25em] text-muted">{t('blessings.subtitle')}</p>
        <h1 className="font-vibes text-display text-ink">{t('blessings.title')}</h1>
        <div className="mx-auto h-[1px] w-16 bg-line" />
        <p className="mx-auto max-w-md font-cormorant text-body text-ink-soft">{t('blessings.description')}</p>
      </div>

      <BlessingPad onSent={addSent} />

      <section aria-labelledby="blessings-wall" className="mt-12 flex w-full max-w-5xl flex-col items-center gap-6">
        <h2 id="blessings-wall" className="text-center font-cormorant text-title text-ink">
          {t('blessings.wallTitle')}
        </h2>
        {blessings && blessings.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line bg-white/60 px-6 py-10 text-center font-cormorant text-body text-ink-soft">
            {t('blessings.empty')}
          </p>
        )}
        {blessings && blessings.length > 0 && <BlessingWall blessings={blessings} />}
      </section>
    </main>
  )
}
