'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { pageToJpeg, sendBlessing } from '@/app/blessings/sendBlessing'
import { drawPage, inkPoint, PAGE_SIZE, toPagePoint, type Stroke } from '@/app/blessings/strokes'
import type { Blessing } from '@/app/blessings/usecase'
import { useTranslation } from '@/locale/I18nContext'

const PENS = [
  { color: '#3B2A22', labelKey: 'blessings.penBrown' },
  { color: '#B0485C', labelKey: 'blessings.penRose' },
  { color: '#4F6B4A', labelKey: 'blessings.penGreen' },
  { color: '#2F5577', labelKey: 'blessings.penBlue' },
] as const

type Status = 'writing' | 'cleared' | 'sending' | 'sent' | 'failed'

const toolButtonClassName =
  'min-h-[44px] rounded-full border border-line bg-white px-5 font-cormorant text-body text-ink-soft transition-colors hover:bg-linen disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'

type Props = {
  /** Called with the saved blessing and a local copy of its picture, which shows before Google has made a thumbnail. */
  onSent: (blessing: Blessing, jpeg: Blob) => void
}

/** A square sheet of paper to write on with a finger, a pen or the mouse. */
export default function BlessingPad({ onSent }: Props) {
  const { t } = useTranslation()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // The line being written, and the pointer writing it, so a palm or a second finger cannot add to it.
  const currentRef = useRef<{ pointerId: number; stroke: Stroke } | null>(null)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [clearedStrokes, setClearedStrokes] = useState<Stroke[] | null>(null)
  const [penColor, setPenColor] = useState<string>(PENS[0].color)
  const [status, setStatus] = useState<Status>('writing')
  const isSending = status === 'sending'
  const isBlank = strokes.length === 0
  const canUndo = (!isBlank || clearedStrokes !== null) && !isSending

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d')
    if (context) drawPage(context, strokes)
  }, [strokes])

  const addPoints = (event: PointerEvent<HTMLCanvasElement>, stroke: Stroke) => {
    const context = event.currentTarget.getContext('2d')
    const pad = event.currentTarget.getBoundingClientRect()
    // Phones report several finger positions per event; using them all keeps fast writing smooth.
    const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? []
    for (const pointer of coalesced.length > 0 ? coalesced : [event]) {
      stroke.points.push(toPagePoint(pointer, pad))
      if (context) inkPoint(context, stroke, stroke.points.length - 1)
    }
  }

  const startStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    if (isSending || currentRef.current || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const stroke: Stroke = { color: penColor, points: [] }
    currentRef.current = { pointerId: event.pointerId, stroke }
    setClearedStrokes(null)
    addPoints(event, stroke)
    setStatus('writing')
  }

  const continueStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    if (currentRef.current?.pointerId === event.pointerId) addPoints(event, currentRef.current.stroke)
  }

  const endStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    const current = currentRef.current
    if (current?.pointerId !== event.pointerId) return
    currentRef.current = null
    // Each point draws up to halfway from the last one, so repeating the last point finishes the line.
    const { color, points } = current.stroke
    setStrokes((finished) => [...finished, { color, points: [...points, points[points.length - 1]] }])
  }

  const handleUndo = () => {
    if (strokes.length > 0) {
      setStrokes((finished) => finished.slice(0, -1))
    } else if (clearedStrokes !== null) {
      setStrokes(clearedStrokes)
      setClearedStrokes(null)
      setStatus('writing')
    }
  }

  const handleClear = () => {
    if (strokes.length === 0) return
    setClearedStrokes(strokes)
    setStrokes([])
    setStatus('cleared')
  }

  const send = async () => {
    if (!canvasRef.current || isBlank || isSending || currentRef.current) return
    setStatus('sending')
    const jpeg = await pageToJpeg(canvasRef.current)
    const result = jpeg && (await sendBlessing(jpeg))
    if (!jpeg || !result?.ok) {
      setStatus('failed')

      return
    }
    setClearedStrokes(null)
    setStrokes([])
    setStatus('sent')
    onSent(result.blessing, jpeg)
  }

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-4">
      <div className="relative w-full rounded-2xl border border-line bg-white p-2 shadow-md">
        <canvas
          ref={canvasRef}
          width={PAGE_SIZE}
          height={PAGE_SIZE}
          role="img"
          aria-label={t('blessings.padLabel')}
          onPointerDown={startStroke}
          onPointerMove={continueStroke}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
          className="block aspect-square w-full cursor-crosshair touch-none select-none rounded-xl [-webkit-touch-callout:none]"
        />
        {/* Faint stationery ruled guides — overlay only so saved JPEGs stay clean paper. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-lg"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent 0, transparent 47px, rgba(168, 144, 112, 0.16) 47px, rgba(168, 144, 112, 0.16) 48px)',
          }}
        />
        {isBlank && (status === 'writing' || status === 'cleared') && (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-6 text-center font-cormorant text-lead italic text-muted"
          >
            {t('blessings.padHint')}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <div role="group" aria-label={t('blessings.pens')} className="flex gap-1">
          {PENS.map(({ color, labelKey }) => (
            <button
              key={color}
              type="button"
              aria-label={t(labelKey)}
              aria-pressed={penColor === color}
              onClick={() => setPenColor(color)}
              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                penColor === color ? 'border-accent' : 'border-transparent'
              }`}
            >
              <span className="h-7 w-7 rounded-full" style={{ backgroundColor: color }} />
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={!canUndo} onClick={handleUndo} className={toolButtonClassName}>
            {t('blessings.undo')}
          </button>
          <button type="button" disabled={isBlank || isSending} onClick={handleClear} className={toolButtonClassName}>
            {t('blessings.clear')}
          </button>
        </div>
      </div>

      <button
        type="button"
        disabled={isBlank || isSending}
        onClick={send}
        className="min-h-[52px] rounded-full bg-accent px-8 font-cormorant text-body tracking-wide text-on-accent shadow-md transition-colors hover:bg-accent-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        {isSending ? t('blessings.sending') : t('blessings.send')}
      </button>
      <p role="status" className="min-h-[1.6em] text-center font-cormorant text-body text-ink-soft">
        {status === 'cleared' && t('blessings.clearedNotice')}
        {status === 'sent' && t('blessings.sent')}
        {status === 'failed' && t('blessings.failed')}
      </p>
    </div>
  )
}
