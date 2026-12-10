'use client'

import Image from 'next/image'
import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { useTranslation } from '@/locale/I18nContext'
import { flapPath, type FlapSide, type StageSize } from '@/app/landing/flapGeometry'
import styles from './envelope.module.css'

type EnvelopeFlapsProps = {
  guestName: string | null
  /** Whether the guest's language is settled, so the translated words and the seal button can show. */
  wordsReady: boolean
  onOpen: () => void
}

/**
 * The textured paper of a flap, cut to its scalloped outline once the stage is measured. Until then, as on the
 * server, the stylesheet cuts it straight.
 */
function FlapPaper({ side, stageSize }: { side: FlapSide; stageSize: StageSize | null }) {
  const cut: CSSProperties | undefined = stageSize ? { clipPath: `path('${flapPath(side, stageSize)}')` } : undefined

  // The shadow sits on a wrapper: a clip path would cut away a shadow drawn on the paper itself.
  return (
    <div className={styles.flapShadow}>
      <div className={styles.flapPaper} style={cut} />
    </div>
  )
}

/** The stage's size in pixels, kept current as the window turns or resizes. */
function useStageSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<StageSize | null>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight })
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  return [ref, size] as const
}

/** One half of the wax seal; the two halves meet along a jagged crack and part as the side flaps swing open. */
function WaxSealHalf({ side }: { side: 'left' | 'right' }) {
  return (
    <div aria-hidden="true" className={`${styles.seal} ${side === 'left' ? styles.sealLeft : styles.sealRight}`}>
      {/* Made from public/wax-seal.png by scripts/wax-seal.mjs. */}
      <Image src="/wax-seal.webp" alt="" fill sizes="124px" preload className={styles.sealImage} />
    </div>
  )
}

/** The back of the envelope: four scalloped flaps meeting under a wax seal, addressed to the guest. */
export default function EnvelopeFlaps({ guestName, wordsReady, onOpen }: EnvelopeFlapsProps) {
  const { t } = useTranslation()
  const [stageRef, stageSize] = useStageSize()

  const handleSealClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    onOpen()
  }

  // From the couple, printed on the top flap, unless the envelope is addressed: then the guest's name takes the top
  // and the couple sign at the bottom. Placed by the guest's name alone, so the server draws the same layout.
  const fromCouple = (
    <>
      <p key={String(wordsReady)} className={`${styles.fromLabel} ${styles.words} font-cormorant italic`}>
        {wordsReady ? t('invitation.loveLetterFrom') : '\u00a0'}
      </p>
      <p className={`${styles.coupleNames} font-vibes`}>
        Parima
        <br />
        &amp; Jinkawin
      </p>
    </>
  )

  return (
    <>
      <div ref={stageRef} className={`${styles.flap} ${styles.flapBottom}`} data-testid="envelope-flap">
        <FlapPaper side="bottom" stageSize={stageSize} />
        {guestName && <div className={`${styles.print} ${styles.printBottom}`}>{fromCouple}</div>}
        {wordsReady && (
          <p aria-hidden="true" className={`${styles.print} ${styles.printHint} font-cormorant`}>
            {t('invitation.tapToOpen')}
          </p>
        )}
      </div>

      <div className={`${styles.flap} ${styles.flapTop}`} data-testid="envelope-flap">
        <FlapPaper side="top" stageSize={stageSize} />
        <div className={`${styles.print} ${styles.printTop}`}>
          {!guestName && fromCouple}
          {guestName && wordsReady && (
            <p className={`${styles.guestLine} ${styles.words} font-cormorant italic`}>
              {t('invitation.dear', { name: guestName })}
            </p>
          )}
        </div>
      </div>

      <div aria-hidden="true" className={`${styles.flap} ${styles.flapLeft}`} data-testid="envelope-flap">
        <FlapPaper side="left" stageSize={stageSize} />
      </div>

      <div aria-hidden="true" className={`${styles.flap} ${styles.flapRight}`} data-testid="envelope-flap">
        <FlapPaper side="right" stageSize={stageSize} />
      </div>

      {/* Each seal half swings with its flap but lies above both, since the scalloped flap tips cross the middle. */}
      <div aria-hidden="true" className={`${styles.flap} ${styles.flapLeft} ${styles.sealCarrier}`}>
        <WaxSealHalf side="left" />
      </div>

      <div aria-hidden="true" className={`${styles.flap} ${styles.flapRight} ${styles.sealCarrier}`}>
        <WaxSealHalf side="right" />
      </div>

      <div aria-hidden="true" className={styles.glint} />

      {wordsReady && (
        <button type="button" className={styles.sealButton} aria-label={t('invitation.openAria')} onClick={handleSealClick} />
      )}
    </>
  )
}
