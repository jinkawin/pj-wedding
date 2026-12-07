'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useTranslation } from '@/locale/I18nContext'
import { LOCALES, NATIVE_LANGUAGE_NAMES, type Locale } from '@/locale/locales'

const FLAGS: Record<Locale, string> = {
  en: '🇬🇧',
  th: '🇹🇭',
  cn: '🇨🇳',
  hi: '🇮🇳',
  ne: '🇳🇵',
  id: '🇮🇩',
  lo: '🇱🇦',
}

export default function LanguageSwitcher() {
  const { locale, setLocale } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)

return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Dropdown Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E0D8C8] bg-white/80 backdrop-blur-sm text-xs font-cormorant font-medium text-[#3B2A22] hover:bg-white transition-all shadow-xs focus:outline-none"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span>{FLAGS[locale]}</span>
        <span className="uppercase tracking-wider font-semibold">{locale.toUpperCase()}</span>
        <svg
          className={`w-3 h-3 text-[#A89070] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-[#E0D8C8] bg-white/95 backdrop-blur-md shadow-lg py-1 z-50 animate-in fade-in zoom-in-95 duration-150">
          {LOCALES.map((code) => {
            const isSelected = locale === code

return (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setLocale(code)
                  setIsOpen(false)
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-cormorant text-left transition-colors ${
                  isSelected
                    ? 'bg-[#C4714A]/10 text-[#C4714A] font-semibold'
                    : 'text-[#5C4033] hover:bg-[#FAF7F1]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span>{FLAGS[code]}</span>
                  <span>{NATIVE_LANGUAGE_NAMES[code]}</span>
                </span>
                {isSelected && <span className="text-[#C4714A]">✓</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
