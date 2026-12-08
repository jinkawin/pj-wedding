'use client'

import type { MouseEvent } from 'react'
import { useTranslation } from '@/locale/I18nContext'
import styles from './envelope.module.css'

type EnvelopeFlapsProps = {
  guestName: string | null
  /** Whether the guest's language is settled, so the translated words and the seal button can show. */
  wordsReady: boolean
  onOpen: () => void
}

/** The paper half of a flap: a gold hairline edge under the textured paper. */
function FlapPaper() {
  return (
    <>
      <div className={styles.flapEdge} />
      <div className={styles.flapPaper} />
    </>
  )
}

/** One half of the wax seal; the two halves meet along a jagged crack and part when the side flaps swing open. */
function WaxSealHalf({ side }: { side: 'left' | 'right' }) {
  return (
    <div aria-hidden="true" className={`${styles.seal} ${side === 'left' ? styles.sealLeft : styles.sealRight}`}>
      <div className={styles.sealWax} />
      <div className={styles.sealRing} />
      <span className={`${styles.monogram} font-vibes`}>PJ</span>
    </div>
  )
}

/** The back of the envelope: four flaps meeting under a wax seal, addressed to the guest. */
export default function EnvelopeFlaps({ guestName, wordsReady, onOpen }: EnvelopeFlapsProps) {
  const { t } = useTranslation()

  const handleSealClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    onOpen()
  }

  return (
    <>
      <div aria-hidden="true" className={`${styles.foldShadow} ${styles.shadowOnCard}`} />

      <div className={`${styles.flap} ${styles.flapBottom}`} data-testid="envelope-flap">
        <FlapPaper />
        {wordsReady && guestName && (
          <p className={`${styles.print} ${styles.printTo} ${styles.words} font-cormorant italic`}>
            {t('invitation.dear', { name: guestName })}
          </p>
        )}
        {wordsReady && (
          <p aria-hidden="true" className={`${styles.print} ${styles.printHint} font-cormorant`}>
            {t('invitation.tapToOpen')}
          </p>
        )}
      </div>

      <div className={`${styles.flap} ${styles.flapTop}`} data-testid="envelope-flap">
        <FlapPaper />
        <div className={`${styles.print} ${styles.printFrom}`}>
          <p key={String(wordsReady)} className={`${styles.fromLabel} ${styles.words} font-cormorant italic`}>
            {wordsReady ? t('invitation.loveLetterFrom') : '\u00a0'}
          </p>
          <p className={`${styles.coupleNames} font-vibes`}>
            Parima
            <br />
            &amp; Jinkawin
          </p>
        </div>
      </div>

      <div aria-hidden="true" className={`${styles.foldShadow} ${styles.shadowOnFlaps}`} />

      <div aria-hidden="true" className={`${styles.flap} ${styles.flapLeft}`} data-testid="envelope-flap">
        <FlapPaper />
        <WaxSealHalf side="left" />
      </div>

      <div aria-hidden="true" className={`${styles.flap} ${styles.flapRight}`} data-testid="envelope-flap">
        <FlapPaper />
        <WaxSealHalf side="right" />
      </div>

      <div aria-hidden="true" className={styles.glint} />

      {wordsReady && (
        <button type="button" className={styles.sealButton} aria-label={t('invitation.openAria')} onClick={handleSealClick} />
      )}
    </>
  )
}
