'use client'

import React, { useState } from 'react'
import { CornerFloralDecoration, FloatingPetals } from '@/components/FloralDecorations'
import { useTranslation } from '@/locale/I18nContext'
import ProfileCard from './ProfileCard'
import QASection from './QASection'

type TabType = 'all' | 'groom' | 'bride' | 'story'

export default function AboutUsPage() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabType>('all')

  return (
    <main className="relative min-h-screen overflow-hidden bg-paper px-4 py-10 text-ink sm:px-6 sm:py-16">
      <CornerFloralDecoration position="top-left" className="absolute left-0 top-0 z-10 w-20 opacity-40 sm:w-24 md:w-28" />
      <CornerFloralDecoration position="top-right" className="absolute right-0 top-0 z-10 w-20 opacity-40 sm:w-24 md:w-28" />
      <CornerFloralDecoration position="bottom-left" className="absolute bottom-0 left-0 z-10 w-20 opacity-40 sm:w-24 md:w-28" />
      <CornerFloralDecoration position="bottom-right" className="absolute bottom-0 right-0 z-10 w-20 opacity-40 sm:w-24 md:w-28" />
      <FloatingPetals count={3} />

      <div className="relative z-20 mx-auto max-w-4xl space-y-10 sm:space-y-14">
        {/* Header Title */}
        <div className="space-y-3 text-center">
          <p className="font-cormorant text-xs uppercase italic tracking-[0.25em] text-muted sm:text-sm">
            {t('about.subtitle')}
          </p>
          <h1 className="font-vibes text-5xl text-ink sm:text-6xl">
            {t('about.title')}
          </h1>
          <div className="mx-auto h-[1px] w-16 bg-line" />
          <p className="mx-auto max-w-lg font-cormorant text-base leading-relaxed text-ink-soft sm:text-lg">
            {t('about.welcome')}
          </p>
        </div>

        {/* Filter Navigation Tabs */}
        <div className="flex flex-wrap justify-center gap-2 border-b border-line pb-3 sm:gap-4">
          {[
            { id: 'all', label: t('about.tabs.all') },
            { id: 'bride', label: t('about.tabs.bride') },
            { id: 'groom', label: t('about.tabs.groom') },
            { id: 'story', label: t('about.tabs.story') },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`rounded-full px-3 py-2 font-cormorant text-xs uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-4 ${
                activeTab === tab.id
                  ? 'bg-accent font-semibold text-on-accent shadow-sm'
                  : 'text-muted hover:bg-[#EAE2D2]/50 hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Profile Cards */}
        {(activeTab === 'all' || activeTab === 'bride' || activeTab === 'groom') && (
          <div className="grid grid-cols-1 items-stretch gap-8 md:grid-cols-2">
            {(activeTab === 'all' || activeTab === 'bride') && <ProfileCard person="bride" />}
            {(activeTab === 'all' || activeTab === 'groom') && <ProfileCard person="groom" />}
          </div>
        )}

        {(activeTab === 'all' || activeTab === 'story') && <QASection />}
      </div>
    </main>
  )
}
