'use client'

import React from 'react'
import Icon from '@/components/Icon'
import { AGENDA_EVENTS, AgendaEvent } from '@/data/agendaData'
import AddToCalendar from '@/components/AddToCalendar'
import { useTranslation } from '@/locale/I18nContext'
import { useWeddingDateText } from '@/hooks/useWeddingDateText'

export default function AgendaPage() {
  const { t } = useTranslation()
  const { dateText, timeText } = useWeddingDateText()

  return (
    <main className="relative min-h-screen overflow-hidden bg-paper px-4 py-8 text-ink sm:px-6 sm:py-14">
      <div className="relative z-20 mx-auto max-w-4xl space-y-8 sm:space-y-12">
        {/* Header Section */}
        <div className="space-y-3 text-center">
          <p className="font-cormorant text-xs uppercase italic tracking-[0.25em] text-muted sm:text-sm">
            {t('agenda.subtitle')}
          </p>
          <h1 className="font-vibes text-5xl text-ink sm:text-6xl">
            {t('agenda.title')}
          </h1>
          <div className="mx-auto h-[1px] w-16 bg-line" />
          <p className="mx-auto max-w-lg font-cormorant text-base text-ink-soft sm:text-lg">
            {t('agenda.description')}
          </p>

          {/* Date & Location Pill Banner */}
          <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
            <span className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white/85 px-4 py-1.5 font-cormorant text-xs text-ink-soft shadow-sm">
              <Icon name="calendar" className="h-4 w-4 text-accent" />
              <span className="text-left">
                <span className="block">{dateText}</span>
                <span className="block">{timeText}</span>
              </span>
            </span>
            <AddToCalendar />
          </div>
        </div>

        {/* Vertical Timeline Container */}
        <div className="relative ml-3 space-y-8 border-l-2 border-line pl-6 sm:ml-6 sm:space-y-10 sm:pl-8">
          {AGENDA_EVENTS.map((event: AgendaEvent) => (
            <div key={event.id} className="group relative">
              <div
                aria-hidden="true"
                className={`absolute -left-[31px] top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-xs shadow-md transition-transform group-hover:scale-110 sm:-left-[39px] sm:h-7 sm:w-7 ${
                  event.highlight
                    ? 'bg-accent text-on-accent ring-4 ring-accent/20'
                    : 'bg-[#EAE2D2] text-ink-soft'
                }`}
              >
                <span>{event.icon}</span>
              </div>

              <div
                className={`rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md sm:p-6 ${
                  event.highlight
                    ? 'border-accent/50 bg-gradient-to-br from-white to-[#FDF9F5]'
                    : 'border-line'
                }`}
              >
                <div className="mb-3 flex flex-col justify-between gap-2 border-b border-line/60 pb-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-accent/10 px-3 py-1 font-cormorant text-xs font-bold uppercase tracking-wider text-accent">
                      {event.time}
                    </span>
                    {event.highlight && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 font-cormorant text-[0.65rem] font-semibold uppercase tracking-wider text-on-accent">
                        <Icon name="star" className="h-2.5 w-2.5" />
                        <span>{t('agenda.highlight')}</span>
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 font-cormorant text-xs text-muted">
                    <Icon name="map" className="h-3.5 w-3.5 text-accent" />
                    <span>{event.location}</span>
                  </span>
                </div>

                <h3 className="mb-1.5 font-cormorant text-xl font-bold text-ink transition-colors group-hover:text-accent sm:text-2xl">
                  {t(`agenda.events.${event.id}.title`)}
                </h3>

                <p className="font-cormorant text-base leading-relaxed text-ink-soft">
                  {t(`agenda.events.${event.id}.desc`)}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Closing Note */}
        <p className="pt-6 text-center font-cormorant text-xs text-muted">
          {t('agenda.timingNote')}
        </p>
      </div>
    </main>
  )
}
