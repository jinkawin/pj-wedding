'use client'

import React, { useState, useRef, useEffect } from 'react'
import Icon from '@/components/Icon'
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
        className="inline-flex min-h-[40px] items-center gap-1.5 px-3 py-1.5 rounded-full border border-line bg-white/85 backdrop-blur-sm text-xs font-cormorant font-medium text-ink hover:bg-white transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span>{FLAGS[locale]}</span>
        <span className="uppercase tracking-wider font-semibold">{locale.toUpperCase()}</span>
        <Icon
          name="chevron"
          className={`h-3 w-3 text-muted transition-transform duration-200 ${isOpen ? '-rotate-90' : 'rotate-90'}`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-line bg-white/95 backdrop-blur-md shadow-lg py-1 z-50 animate-fadeIn">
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
                    ? 'bg-accent/10 text-accent font-semibold'
                    : 'text-ink-soft hover:bg-paper'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span>{FLAGS[code]}</span>
                  <span>{NATIVE_LANGUAGE_NAMES[code]}</span>
                </span>
                {isSelected && <Icon name="check" className="h-3.5 w-3.5 text-accent" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
