'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import Icon from '@/components/Icon'
import { useTranslation } from '@/locale/I18nContext'

const MUTED_KEY = 'pj_wedding_music_muted'
// Browsers allow sound only after one of these; a touch that ends in a scroll does not count, so click covers taps.
const GESTURE_EVENTS = ['click', 'keydown', 'touchend'] as const

type BackgroundMusic = { muted: boolean; toggleMuted: () => void }

const BackgroundMusicContext = createContext<BackgroundMusic | null>(null)

/** Loops the opening song while the tab is in view, starting at the guest's first tap (the envelope's seal). */
export function BackgroundMusicProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [muted, setMuted] = useState(false)
  // The couple's admin page stays quiet.
  const isQuietPage = usePathname().startsWith('/admin')

  // Kept for the tab only, so a reload stays muted and the next visit plays again.
  useEffect(() => {
    setMuted(sessionStorage.getItem(MUTED_KEY) === 'true')
  }, [])

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted
  }, [muted])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || isQuietPage) return

    const stopListening = () => GESTURE_EVENTS.forEach((event) => document.removeEventListener(event, play, true))
    function play() {
      if (audio?.paused) audio.play().then(stopListening, () => {})
    }

    // Hidden tabs go quiet; coming back resumes only the song that hiding stopped.
    let pausedByHiding = false
    function onVisibilityChange() {
      if (!audio) return
      if (document.hidden) {
        pausedByHiding = !audio.paused
        audio.pause()
      } else if (pausedByHiding) {
        pausedByHiding = false
        play()
      }
    }

    GESTURE_EVENTS.forEach((event) => document.addEventListener(event, play, true))
    document.addEventListener('visibilitychange', onVisibilityChange)
    play()

    return () => {
      stopListening()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      audio.pause()
    }
  }, [isQuietPage])

  const toggleMuted = useCallback(() => {
    const next = !muted
    sessionStorage.setItem(MUTED_KEY, String(next))
    setMuted(next)
  }, [muted])

  return (
    <BackgroundMusicContext.Provider value={{ muted, toggleMuted }}>
      <audio ref={audioRef} src="/audio/opening.m4a" loop preload="auto" />
      {children}
    </BackgroundMusicContext.Provider>
  )
}

type MuteButtonProps = {
  variant?: 'default' | 'envelope'
  className?: string
}

export function MuteButton({ variant = 'default', className = '' }: MuteButtonProps) {
  const music = useContext(BackgroundMusicContext)
  const { t } = useTranslation()
  if (!music) return null

  const styleClass =
    variant === 'envelope'
      ? 'h-11 w-11 border-[#ecd3a0]/40 bg-[#240c12]/75 text-[#ecd3a0] hover:bg-[#240c12]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ecd3a0]'
      : 'h-10 w-10 border-line bg-white/85 text-ink hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        music.toggleMuted()
      }}
      aria-label={t(music.muted ? 'music.unmute' : 'music.mute')}
      aria-pressed={music.muted}
      className={`inline-flex items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-colors ${styleClass} ${className}`}
    >
      <Icon name={music.muted ? 'soundOff' : 'sound'} className="h-[18px] w-[18px]" />
    </button>
  )
}
