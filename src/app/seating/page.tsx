'use client'

import React, { useState, useMemo, useRef } from 'react'
import Icon from '@/components/Icon'
import { SEATING_TABLES, searchGuests, Table, TableCategory, SearchResult } from '@/data/seatingData'
import { useTranslation } from '@/locale/I18nContext'

const CATEGORY_COLORS: Record<TableCategory, { bg: string; border: string; text: string; lightBg: string }> = {
  vip: {
    bg: '#9A5230',
    border: '#7D4022',
    text: '#FAF4EB',
    lightBg: '#F7EBE4',
  },
  bride_family: {
    bg: '#9B5B56',
    border: '#7D4541',
    text: '#FAF4EB',
    lightBg: '#F5ECEB',
  },
  groom_family: {
    bg: '#627264',
    border: '#4D5B4F',
    text: '#FAF4EB',
    lightBg: '#ECF0ED',
  },
  friends: {
    bg: '#7A5A44',
    border: '#5C4033',
    text: '#FAF4EB',
    lightBg: '#F6F3EE',
  },
  colleagues: {
    bg: '#75685B',
    border: '#5B5045',
    text: '#FAF4EB',
    lightBg: '#EDEAE6',
  },
}

const CATEGORIES: TableCategory[] = ['vip', 'bride_family', 'groom_family', 'friends', 'colleagues']

export default function SeatingPage() {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTableId, setSelectedTableId] = useState<number | null>(1)
  const [highlightedGuestName, setHighlightedGuestName] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map')
  const [zoomLevel, setZoomLevel] = useState<number>(1)
  const floorPlanRef = useRef<HTMLDivElement>(null)

  const searchResults: SearchResult[] = useMemo(() => {
    return searchGuests(searchQuery)
  }, [searchQuery])

  const filteredTables = useMemo(() => {
    if (selectedCategory === 'all') return SEATING_TABLES

    return SEATING_TABLES.filter((table) => table.category === selectedCategory)
  }, [selectedCategory])

  const selectedTable = useMemo(() => {
    return SEATING_TABLES.find((table) => table.id === selectedTableId) ?? SEATING_TABLES[0]
  }, [selectedTableId])

  const categoryLabel = (category: TableCategory) => t(`seating.categories.${category}`)

  const handleSelectSearchResult = (result: SearchResult) => {
    setSelectedTableId(result.table.id)
    setHighlightedGuestName(result.seat.guestName)
    setViewMode('map')
    if (window.innerWidth < 768 && floorPlanRef.current) {
      floorPlanRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  const handleSelectTable = (table: Table) => {
    setSelectedTableId(table.id)
    setHighlightedGuestName(null)
  }

  const handleClearSearch = () => {
    setSearchQuery('')
    setHighlightedGuestName(null)
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-paper px-4 py-8 text-ink sm:px-6 sm:py-12">
      <div className="relative z-20 mx-auto max-w-6xl space-y-8">
        {/* Header Title */}
        <div className="space-y-3 text-center">
          <p className="font-cormorant text-xs uppercase italic tracking-[0.25em] text-muted sm:text-sm">
            {t('seating.subtitle')}
          </p>
          <h1 className="font-vibes text-5xl text-ink sm:text-6xl">
            {t('seating.title')}
          </h1>
          <div className="mx-auto h-[1px] w-16 bg-line" />
          <p className="mx-auto max-w-lg font-cormorant text-base text-ink-soft sm:text-lg">
            {t('seating.description')}
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted">
              <Icon name="search" className="h-4 w-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('seating.searchPlaceholder')}
              className="w-full rounded-full border border-line bg-white py-3 pl-10 pr-10 font-cormorant text-sm text-ink placeholder-muted shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-accent/40"
              aria-label={t('seating.searchAria')}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-muted hover:text-ink"
                aria-label={t('seating.clearSearch')}
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            )}
          </div>

          {searchQuery.trim().length > 0 && (
            <div className="z-30 max-h-64 space-y-1 overflow-y-auto rounded-2xl border border-line bg-white p-2 font-cormorant shadow-lg animate-fadeIn">
              <div className="flex items-center justify-between border-b border-line/60 px-3 py-1.5 text-[0.7rem] font-semibold uppercase tracking-wider text-muted">
                <span>{t('seating.resultsCount', { count: searchResults.length })}</span>
                {searchResults.length > 0 && (
                  <span className="text-[0.65rem] text-accent">{t('seating.tapToHighlight')}</span>
                )}
              </div>

              {searchResults.length === 0 ? (
                <div className="p-4 text-center font-cormorant text-base text-ink-soft">
                  {t('seating.noResults')}
                </div>
              ) : (
                searchResults.map(({ table, seat }) => (
                  <button
                    key={`${table.id}-${seat.seatNumber}`}
                    type="button"
                    onClick={() => handleSelectSearchResult({ table, seat })}
                    className="group flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors hover:bg-paper"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/10 text-xs font-semibold text-accent">
                        {seat.seatNumber}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-ink transition-colors group-hover:text-accent">
                          {seat.guestName}
                        </p>
                        {seat.relationship && (
                          <p className="text-xs text-muted">{seat.relationship}</p>
                        )}
                      </div>
                    </div>
                    <span className="rounded-full bg-[#EAE2D2]/70 px-2.5 py-1 text-xs font-medium text-ink-soft">
                      {table.name}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}

          {/* View Toggle & Category Filter */}
          <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
            <div className="scrollbar-none flex w-full items-center gap-1.5 overflow-x-auto pb-1 sm:w-auto sm:pb-0">
              <button
                type="button"
                aria-pressed={selectedCategory === 'all'}
                onClick={() => setSelectedCategory('all')}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 font-cormorant text-xs tracking-wide transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  selectedCategory === 'all'
                    ? 'bg-accent font-semibold text-on-accent shadow-sm'
                    : 'border border-line bg-white/85 text-ink-soft hover:bg-[#EAE2D2]/50'
                }`}
              >
                {t('seating.allCategories')}
              </button>
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selectedCategory === category}
                  onClick={() => setSelectedCategory(category)}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 font-cormorant text-xs tracking-wide transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    selectedCategory === category
                      ? 'bg-accent font-semibold text-on-accent shadow-sm'
                      : 'border border-line bg-white/85 text-ink-soft hover:bg-[#EAE2D2]/50'
                  }`}
                >
                  {categoryLabel(category)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 self-end rounded-full border border-line bg-white p-1 shadow-sm sm:self-auto">
              <button
                type="button"
                aria-pressed={viewMode === 'map'}
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-cormorant text-xs uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  viewMode === 'map'
                    ? 'bg-ink font-semibold text-on-accent'
                    : 'text-ink-soft hover:text-ink'
                }`}
              >
                <Icon name="map" className="h-3.5 w-3.5" />
                <span>{t('seating.viewMap')}</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-cormorant text-xs uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  viewMode === 'list'
                    ? 'bg-ink font-semibold text-on-accent'
                    : 'text-ink-soft hover:text-ink'
                }`}
              >
                <Icon name="list" className="h-3.5 w-3.5" />
                <span>{t('seating.viewList')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        {viewMode === 'map' ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12" ref={floorPlanRef}>
            {/* Interactive Floor Plan Map (8 Columns) */}
            <div className="relative rounded-2xl border border-line bg-white p-4 shadow-md sm:p-6 lg:col-span-8">
              <div className="mb-4 flex items-center justify-between border-b border-line/60 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-accent" aria-hidden="true" />
                  <span className="font-cormorant text-xs uppercase tracking-wider text-muted">
                    {t('seating.floorPlanLabel')}
                  </span>
                </div>
                <div className="flex items-center gap-1 font-cormorant text-xs">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                    className="flex h-8 w-8 items-center justify-center rounded border border-line text-ink hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    aria-label={t('seating.zoomOut')}
                  >
                    −
                  </button>
                  <span className="px-2 text-xs lining-nums tabular-nums text-ink-soft">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
                    className="flex h-8 w-8 items-center justify-center rounded border border-line text-ink hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    aria-label={t('seating.zoomIn')}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomLevel(1)}
                    className="ml-1 rounded border border-line px-2.5 py-1 text-xs text-ink-soft hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {t('seating.zoomReset')}
                  </button>
                </div>
              </div>

              {/* Scrollable / Pannable Floor Plan Wrapper */}
              <div
                data-testid="floor-plan-scroll"
                className="h-[560px] w-full overflow-auto rounded-xl border-2 border-dashed border-line bg-paper"
              >
                <div
                  className="relative transition-[width,height] duration-200"
                  style={{
                    width: `${Math.round(zoomLevel * 100)}%`,
                    minWidth: `${Math.round(520 * zoomLevel)}px`,
                    height: `${Math.round(560 * zoomLevel)}px`,
                  }}
                >
                  {/* NORTH: Main Stage & Arch */}
                  <div className="absolute left-1/2 top-2 z-10 w-4/5 max-w-sm -translate-x-1/2 rounded-b-xl bg-gradient-to-r from-accent-hover via-accent to-accent-hover px-4 py-2 text-center text-on-accent shadow-sm">
                    <p className="inline-flex items-center justify-center gap-1.5 font-cormorant text-xs font-semibold uppercase tracking-widest">
                      <Icon name="crown" className="h-3.5 w-3.5" />
                      <span>{t('seating.stage')}</span>
                    </p>
                    <p className="font-cormorant text-[0.68rem] opacity-90">
                      Parima &amp; Jinkawin
                    </p>
                  </div>

                  {/* CENTER: Bridal Walkway Carpet */}
                  <div className="pointer-events-none absolute bottom-12 left-1/2 top-12 flex w-12 -translate-x-1/2 flex-col items-center justify-center border-x border-[#E2D8C6] bg-[#F3ECE0] opacity-80 sm:w-16">
                    <span className="rotate-90 whitespace-nowrap font-cormorant text-[0.65rem] uppercase tracking-[0.25em] text-muted">
                      {t('seating.walkway')}
                    </span>
                  </div>

                  {/* SOUTH: Ballroom Entrance */}
                  <div className="absolute bottom-2 left-1/2 z-10 w-3/5 max-w-xs -translate-x-1/2 rounded-t-xl bg-ink px-4 py-1.5 text-center text-on-accent shadow-sm">
                    <p className="inline-flex items-center justify-center gap-1.5 font-cormorant text-[0.68rem] font-medium uppercase tracking-widest">
                      <Icon name="door" className="h-3.5 w-3.5" />
                      <span>{t('seating.entrance')}</span>
                    </p>
                  </div>

                  {/* Corner Facilities Badges */}
                  <div className="absolute left-3 top-4 inline-flex items-center gap-1 rounded border border-line bg-white/85 px-2 py-1 font-cormorant text-[0.7rem] text-muted">
                    <Icon name="camera" className="h-3.5 w-3.5 text-accent" />
                    <span>{t('seating.facilityPhotoBooth')}</span>
                  </div>
                  <div className="absolute right-3 top-4 inline-flex items-center gap-1 rounded border border-line bg-white/85 px-2 py-1 font-cormorant text-[0.7rem] text-muted">
                    <Icon name="refreshment" className="h-3.5 w-3.5 text-accent" />
                    <span>{t('seating.facilityDrinks')}</span>
                  </div>
                  <div className="absolute bottom-4 left-3 inline-flex items-center gap-1 rounded border border-line bg-white/85 px-2 py-1 font-cormorant text-[0.7rem] text-muted">
                    <Icon name="compass" className="h-3.5 w-3.5 text-accent" />
                    <span>{t('seating.facilityRestrooms')}</span>
                  </div>
                  <div className="absolute bottom-4 right-3 inline-flex items-center gap-1 rounded border border-line bg-white/85 px-2 py-1 font-cormorant text-[0.7rem] text-muted">
                    <Icon name="gift" className="h-3.5 w-3.5 text-accent" />
                    <span>{t('seating.facilityGift')}</span>
                  </div>

                  {/* Semantic Banquet Table Buttons */}
                  {SEATING_TABLES.map((table) => {
                    const isSelected = selectedTableId === table.id
                    const hasSearchedGuest =
                      highlightedGuestName &&
                      table.guests.some((g) => g.guestName === highlightedGuestName)
                    const isCategoryMatch =
                      selectedCategory === 'all' || table.category === selectedCategory
                    const colors = CATEGORY_COLORS[table.category]

                    return (
                      <button
                        key={table.id}
                        type="button"
                        onClick={() => handleSelectTable(table)}
                        aria-pressed={isSelected}
                        aria-label={`${table.name}, ${t('seating.capacity', { current: table.guests.length, max: table.capacity })}`}
                        style={{
                          left: `${table.x}%`,
                          top: `${table.y}%`,
                          transform: 'translate(-50%, -50%)',
                        }}
                        className={`group absolute z-20 flex flex-col items-center rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                          !isCategoryMatch ? 'scale-90 opacity-35' : 'opacity-100'
                        }`}
                      >
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-2 rounded-full bg-accent/20 animate-ping"
                          />
                        )}

                        <span
                          className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 text-center shadow-md transition-all duration-200 sm:h-16 sm:w-16 ${
                            isSelected
                              ? 'scale-110 shadow-lg ring-4 ring-accent/40'
                              : 'hover:scale-105'
                          }`}
                          style={{
                            backgroundColor: isSelected ? colors.bg : 'white',
                            borderColor: colors.border,
                            color: isSelected ? colors.text : colors.border,
                          }}
                        >
                          <span className="font-cormorant text-base font-bold leading-tight sm:text-lg">
                            T-{table.id}
                          </span>
                          <span
                            className={`font-cormorant text-[0.62rem] font-medium uppercase ${
                              isSelected ? 'text-on-accent/95' : 'text-ink-soft'
                            }`}
                          >
                            {t('seating.pax', { count: table.capacity })}
                          </span>

                          {hasSearchedGuest && (
                            <span className="absolute -right-3 -top-2.5 inline-flex animate-bounce items-center gap-0.5 rounded-full bg-accent px-1.5 py-0.5 text-[0.58rem] font-bold text-on-accent shadow-md">
                              <Icon name="star" className="h-2.5 w-2.5" />
                              <span>{t('seating.foundBadge')}</span>
                            </span>
                          )}
                        </span>

                        <span className="mt-1 whitespace-nowrap rounded-md border border-line bg-white/95 px-1.5 py-0.5 font-cormorant text-[0.62rem] font-semibold text-ink-soft shadow-sm">
                          {categoryLabel(table.category)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Selected Table Details Panel (4 Columns) */}
            <div className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-md lg:col-span-4">
              <div className="flex items-center justify-between border-b border-line/60 pb-3">
                <div>
                  <span
                    className="rounded-full px-2 py-0.5 font-cormorant text-[0.68rem] font-semibold uppercase"
                    style={{
                      backgroundColor: CATEGORY_COLORS[selectedTable.category].lightBg,
                      color: CATEGORY_COLORS[selectedTable.category].border,
                    }}
                  >
                    {categoryLabel(selectedTable.category)}
                  </span>
                  <h2 className="mt-1 font-cormorant text-2xl font-bold text-ink">
                    {selectedTable.name}
                  </h2>
                </div>
                <div className="text-right">
                  <span className="font-cormorant text-xs font-medium text-muted">
                    {t('seating.capacity', {
                      current: selectedTable.guests.length,
                      max: selectedTable.capacity,
                    })}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-cormorant text-xs font-semibold uppercase tracking-wider text-muted">
                  {t('seating.tableGuests')}
                </p>
                <div className="max-h-96 divide-y divide-line/60 overflow-y-auto pr-1">
                  {selectedTable.guests.map((guest) => {
                    const isHighlighted = highlightedGuestName === guest.guestName

                    return (
                      <div
                        key={guest.seatNumber}
                        className={`flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors ${
                          isHighlighted
                            ? 'border border-accent/40 bg-accent/15'
                            : 'hover:bg-paper'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                              isHighlighted
                                ? 'bg-accent text-on-accent'
                                : 'bg-[#EAE2D2] text-ink-soft'
                            }`}
                          >
                            {guest.seatNumber}
                          </span>
                          <div>
                            <p
                              className={`text-sm font-medium ${
                                isHighlighted ? 'font-bold text-accent' : 'text-ink'
                              }`}
                            >
                              {guest.guestName}
                            </p>
                            {guest.relationship && (
                              <p className="text-[0.7rem] text-muted">
                                {guest.relationship}
                              </p>
                            )}
                          </div>
                        </div>

                        {isHighlighted && (
                          <span className="rounded bg-accent px-2 py-0.5 font-cormorant text-[0.65rem] font-bold uppercase tracking-wider text-on-accent">
                            {t('seating.yourSeat')}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-line bg-paper p-3 font-cormorant text-sm leading-relaxed text-ink-soft">
                <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>
                  <strong>{t('seating.tipLabel')}</strong> {t('seating.usherTip')}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredTables.map((table) => (
              <div
                key={table.id}
                className="space-y-3 rounded-2xl border border-line bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 border-b border-line/60 pb-2">
                  <h3 className="font-cormorant text-lg font-bold text-ink">
                    {table.name}
                  </h3>
                  <span className="shrink-0 rounded-full bg-[#EAE2D2] px-2 py-0.5 font-cormorant text-[0.65rem] font-medium text-ink-soft">
                    {categoryLabel(table.category)}
                  </span>
                </div>
                <div className="space-y-1.5 font-cormorant text-xs">
                  {table.guests.map((guest) => (
                    <div
                      key={guest.seatNumber}
                      className="flex items-center justify-between rounded px-1.5 py-1 hover:bg-paper"
                    >
                      <span className="font-medium text-ink">
                        {guest.seatNumber}. {guest.guestName}
                      </span>
                      {guest.relationship && (
                        <span className="text-[0.68rem] text-muted">
                          {guest.relationship}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
