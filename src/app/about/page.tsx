'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { CornerFloralDecoration, FloatingPetals } from '@/components/FloralDecorations'
import { useTranslation } from '@/locale/I18nContext'
import ProfileCard from './ProfileCard'
import QASection from './QASection'

type TabType = 'all' | 'groom' | 'bride' | 'story'

export default function AboutUsPage() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabType>('all')

  return (
    <main className="min-h-screen bg-[#FAF7F1] text-[#3B2A22] px-4 sm:px-6 py-10 sm:py-16 relative overflow-hidden">
      {/* Minimal Decorative Florals for About page */}
      <CornerFloralDecoration position="top-left" className="absolute top-0 left-0 z-10 w-20 sm:w-24 md:w-28 opacity-40" />
      <CornerFloralDecoration position="top-right" className="absolute top-0 right-0 z-10 w-20 sm:w-24 md:w-28 opacity-40" />
      <CornerFloralDecoration position="bottom-left" className="absolute bottom-0 left-0 z-10 w-20 sm:w-24 md:w-28 opacity-40" />
      <CornerFloralDecoration position="bottom-right" className="absolute bottom-0 right-0 z-10 w-20 sm:w-24 md:w-28 opacity-40" />
      <FloatingPetals count={3} />

      <div className="max-w-4xl mx-auto z-20 relative space-y-10 sm:space-y-14">
        {/* Header Title */}
        <div className="text-center space-y-3">
          <p className="font-cormorant italic tracking-[0.25em] uppercase text-[#A89070] text-xs sm:text-sm">
            {t('about.subtitle')}
          </p>
          <h1 className="font-vibes text-5xl sm:text-6xl text-[#3B2A22]">
            {t('about.title')}
          </h1>
          <div className="w-16 h-[1px] bg-[#E0D8C8] mx-auto" />
          <p className="font-cormorant text-base sm:text-lg text-[#5C4033] max-w-lg mx-auto leading-relaxed">
            {t('about.welcome')}
          </p>
        </div>

        {/* Filter Navigation Tabs */}
        <div className="flex justify-center gap-2 sm:gap-4 border-b border-[#E0D8C8] pb-3 flex-wrap">
          {[
            { id: 'all', label: t('about.tabs.all') },
            { id: 'bride', label: t('about.tabs.bride') },
            { id: 'groom', label: t('about.tabs.groom') },
            { id: 'story', label: t('about.tabs.story') },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`font-cormorant uppercase text-xs tracking-[0.14em] px-3 sm:px-4 py-2 transition-colors rounded-sm ${
                activeTab === tab.id
                  ? 'bg-[#C4714A] text-[#FAF4EB] font-medium shadow-sm'
                  : 'text-[#A89070] hover:text-[#3B2A22] hover:bg-[#EAE2D2]/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── PROFILE CARDS SECTION ── */}
        {(activeTab === 'all' || activeTab === 'bride' || activeTab === 'groom') && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            {(activeTab === 'all' || activeTab === 'bride') && <ProfileCard person="bride" />}
            {(activeTab === 'all' || activeTab === 'groom') && <ProfileCard person="groom" />}
          </div>
        )}

        {(activeTab === 'all' || activeTab === 'story') && <QASection />}

        {/* Footer Navigation Back Button */}
        <div className="text-center pt-4">
          <Link
            href="/overview"
            className="inline-block font-cormorant uppercase text-xs tracking-[0.18em] px-6 py-3 rounded bg-[#C4714A] text-[#FAF4EB] hover:bg-[#A85E38] transition-colors shadow-sm"
          >
            {t('about.backToOverview')}
          </Link>
        </div>
      </div>
    </main>
  )
}
