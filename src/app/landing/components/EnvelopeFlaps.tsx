import Image from 'next/image'
import type { MouseEvent } from 'react'
import { preload } from 'react-dom'
import { useTranslation } from '@/locale/I18nContext'
import styles from './envelope.module.css'

type EnvelopeFlapsProps = {
  /** Whether the guest's language is settled, so the translated words and the seal button can show. */
  wordsReady: boolean
  onTap: () => void
}

/** In drawing order: the side flaps close over the ends. */
const FLAPS = [
  { side: 'bottom', flap: styles.flapBottom, shadow: styles.shadowBottom },
  { side: 'top', flap: styles.flapTop, shadow: styles.shadowTop },
  { side: 'right', flap: styles.flapRight, shadow: styles.shadowRight },
  { side: 'left', flap: styles.flapLeft, shadow: styles.shadowLeft },
] as const

/** One half of the wax seal; the two halves meet along a jagged crack and part as the side flaps swing open. */
function WaxSealHalf({ side }: { side: 'left' | 'right' }) {
  return (
    <div aria-hidden="true" className={`${styles.seal} ${side === 'left' ? styles.sealLeft : styles.sealRight}`}>
      {/* Made from public/wax-seal.png by scripts/wax-seal.mjs. */}
      <Image src="/wax-seal.webp" alt="" fill sizes="124px" preload className={styles.sealImage} />
    </div>
  )
}

/** The back of the envelope: four embossed flaps, drawn by scripts/envelope-art.mjs, meeting under a wax seal. */
export default function EnvelopeFlaps({ wordsReady, onTap }: EnvelopeFlapsProps) {
  const { t } = useTranslation()

  // The stylesheet asks for these only once it has loaded, and they are the first thing the guest sees.
  for (const { side } of FLAPS) preload(`/envelope/${side}.webp`, { as: 'image', fetchPriority: 'high' })

  const handleSealClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    onTap()
  }

  return (
    <>
      {FLAPS.map(({ side, shadow }) => (
        <div key={side} aria-hidden="true" className={`${styles.shadow} ${shadow}`} />
      ))}

      {FLAPS.map(({ side, flap }) => (
        <div key={side} aria-hidden="true" className={`${styles.flap} ${flap}`} data-testid="envelope-flap">
          <div className={styles.flapEdge}>
            <div className={styles.flapPaper} />
          </div>
          <div className={styles.flapLight} />
        </div>
      ))}

      {/* Each seal half swings with its flap but lies above both, since the flap tips cross the middle. */}
      <div aria-hidden="true" className={`${styles.flap} ${styles.flapLeft} ${styles.sealCarrier}`}>
        <WaxSealHalf side="left" />
      </div>
      <div aria-hidden="true" className={`${styles.flap} ${styles.flapRight} ${styles.sealCarrier}`}>
        <WaxSealHalf side="right" />
      </div>

      <div aria-hidden="true" className={styles.glint} />

      {wordsReady && (
        <>
          <p aria-hidden="true" className={`${styles.tapHint} font-cormorant`}>
            {t('invitation.tapToOpen')}
          </p>
          <button type="button" className={styles.sealButton} aria-label={t('invitation.openAria')} onClick={handleSealClick} />
        </>
      )}
    </>
  )
}
