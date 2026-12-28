'use client'

import { useState, useRef, useEffect } from 'react'
import Icon from '@/components/Icon'
import { useTranslation } from '@/locale/I18nContext'
import { weddingConfig } from '@/configs/app'
import { getCalendarEventTimes } from '@/libs/calendarEvent'

export default function AddToCalendar() {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)

    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const title = 'Parima & Jinkawin Wedding'
  const description = 'Join us in celebrating the wedding of Parima & Jinkawin!'
  const location = `${weddingConfig.location.venueName}, ${weddingConfig.location.area}`

  const { startUtc: startTimeUtc, endUtc: endTimeUtc, startIso, endIso } = getCalendarEventTimes(
    new Date(weddingConfig.weddingDate),
  )

  const googleUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    title,
  )}&dates=${startTimeUtc}/${endTimeUtc}&details=${encodeURIComponent(
    description,
  )}&location=${encodeURIComponent(location)}`

  const outlookUrl = `https://outlook.live.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(
    title,
  )}&startdt=${encodeURIComponent(startIso)}&enddt=${encodeURIComponent(endIso)}&body=${encodeURIComponent(
    description,
  )}&location=${encodeURIComponent(location)}`

  const handleDownloadIcs = () => {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Parima & Jinkawin Wedding//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `SUMMARY:${title}`,
      `DESCRIPTION:${description}`,
      `LOCATION:${location}`,
      `DTSTART:${startTimeUtc}`,
      `DTEND:${endTimeUtc}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'wedding-parima-jinkawin.ics')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    setIsOpen(false)
  }

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-accent/40 bg-white/85 px-4 py-2 font-cormorant text-xs font-semibold uppercase tracking-wider text-accent shadow-sm transition-all duration-200 hover:bg-ivory hover:shadow active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <Icon name="calendar" className="h-4 w-4 text-accent" />
        <span>{t('countdown.addToCalendar')}</span>
        <Icon
          name="chevron"
          className={`h-3 w-3 text-accent transition-transform duration-200 ${isOpen ? '-rotate-90' : 'rotate-90'}`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-1/2 z-30 mt-2 w-52 -translate-x-1/2 rounded-xl border border-line bg-white py-1 font-cormorant text-xs text-ink shadow-lg animate-fadeIn">
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-ink-soft transition-colors hover:bg-paper"
          >
            <span>{t('countdown.googleCalendar')}</span>
          </a>

          <button
            type="button"
            onClick={handleDownloadIcs}
            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-ink-soft transition-colors hover:bg-paper"
          >
            <span>{t('countdown.appleCalendar')}</span>
          </button>

          <a
            href={outlookUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2.5 border-t border-line/60 px-4 py-2.5 text-ink-soft transition-colors hover:bg-paper"
          >
            <span>{t('countdown.outlookCalendar')}</span>
          </a>
        </div>
      )}
    </div>
  )
}
