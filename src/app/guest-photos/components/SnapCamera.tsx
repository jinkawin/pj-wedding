'use client'

import { useEffect, useRef, useState } from 'react'
import { sendSnap, snapFrame } from '@/app/guest-photos/snapPhoto'
import { useTranslation } from '@/locale/I18nContext'

type Facing = 'environment' | 'user'
type Shot = { jpeg: Blob; previewUrl: string }
type Stage =
  | { kind: 'opening' }
  | { kind: 'live' }
  | { kind: 'blocked' }
  | { kind: 'sending'; shot: Shot }
  | { kind: 'sent'; shot: Shot }
  | { kind: 'failed'; shot: Shot }

type Props = { nickname: string; snapsLeft: number; onSent: () => void }

const textButtonClassName =
  'min-h-[44px] rounded-full border border-[#E0D8C8] bg-white px-5 font-cormorant text-base text-[#5C4033] hover:bg-[#EEE8DC]'

const stopStream = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop())

/** A 4:3 camera: one tap takes the photo and sends it straight to the couple's inbox. */
export default function SnapCamera({ nickname, snapsLeft, onSent }: Props) {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [facing, setFacing] = useState<Facing>('environment')
  const [attempt, setAttempt] = useState(0)
  const [canFlip, setCanFlip] = useState(false)
  const [stage, setStage] = useState<Stage>({ kind: 'opening' })

  useEffect(() => {
    let stream: MediaStream | null = null
    let cancelled = false
    setStage({ kind: 'opening' })
    if (!navigator.mediaDevices?.getUserMedia) {
      setStage({ kind: 'blocked' })

      return
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false })
      .then(async (opened) => {
        if (cancelled) return stopStream(opened)
        stream = opened
        const video = videoRef.current
        if (!video) return
        video.srcObject = opened
        await video.play()
        if (cancelled) return
        setStage({ kind: 'live' })
        const devices = await navigator.mediaDevices.enumerateDevices()
        setCanFlip(devices.filter((device) => device.kind === 'videoinput').length > 1)
      })
      .catch(() => {
        if (!cancelled) setStage({ kind: 'blocked' })
      })

    return () => {
      cancelled = true
      if (stream) stopStream(stream)
    }
  }, [facing, attempt])

  const shotUrl = 'shot' in stage ? stage.shot.previewUrl : null
  useEffect(() => (shotUrl ? () => URL.revokeObjectURL(shotUrl) : undefined), [shotUrl])

  const send = async (shot: Shot) => {
    setStage({ kind: 'sending', shot })
    const result = await sendSnap(shot.jpeg, nickname)
    if (result.ok) onSent()
    setStage({ kind: result.ok ? 'sent' : 'failed', shot })
  }

  const snap = async () => {
    const video = videoRef.current
    if (stage.kind !== 'live' || !video) return
    const jpeg = await snapFrame(video, facing === 'user')
    if (!jpeg) return
    await send({ jpeg, previewUrl: URL.createObjectURL(jpeg) })
  }

  const backToCamera = () => setStage({ kind: 'live' })

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-4">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#2B1F19] shadow-xl">
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label={t('guestPhotos.cameraPreview')}
          className={`absolute inset-0 h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`}
        />
        {shotUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- a local blob of the photo just taken
          <img src={shotUrl} alt={t('guestPhotos.yourPhoto')} className="absolute inset-0 h-full w-full object-cover" />
        )}
        {stage.kind === 'blocked' && (
          <p className="absolute inset-0 flex items-center justify-center p-6 text-center font-cormorant text-lg text-[#FAF4EB]">
            {t('guestPhotos.cameraBlocked')}
          </p>
        )}
      </div>

      <p role="status" className="min-h-[1.5rem] text-center font-cormorant text-base text-[#5C4033]">
        {stage.kind === 'sending' && t('guestPhotos.sending')}
        {stage.kind === 'sent' && t('guestPhotos.sent')}
        {stage.kind === 'failed' && t('guestPhotos.failed')}
      </p>

      {(stage.kind === 'live' || stage.kind === 'opening') && (
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => void snap()}
            disabled={stage.kind !== 'live'}
            aria-label={t('guestPhotos.snap')}
            className="h-[72px] w-[72px] rounded-full border-4 border-[#C4714A] bg-white shadow-md transition-transform active:scale-90 disabled:opacity-40"
          />
          {canFlip && (
            <button type="button" onClick={() => setFacing((current) => (current === 'user' ? 'environment' : 'user'))} className={textButtonClassName}>
              {t('guestPhotos.flip')}
            </button>
          )}
        </div>
      )}
      {stage.kind === 'blocked' && (
        <button type="button" onClick={() => setAttempt((count) => count + 1)} className={textButtonClassName}>
          {t('guestPhotos.retry')}
        </button>
      )}
      {stage.kind === 'sent' && snapsLeft > 0 && (
        <button type="button" onClick={backToCamera} className={textButtonClassName}>
          {t('guestPhotos.another')}
        </button>
      )}
      {stage.kind === 'failed' && (
        <div className="flex gap-3">
          <button type="button" onClick={() => void send(stage.shot)} className={textButtonClassName}>
            {t('guestPhotos.retry')}
          </button>
          <button type="button" onClick={backToCamera} className={textButtonClassName}>
            {t('guestPhotos.retake')}
          </button>
        </div>
      )}
    </div>
  )
}
