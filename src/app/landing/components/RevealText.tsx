import { Fragment, type CSSProperties } from 'react'
import { splitForReveal } from '@/app/landing/splitForReveal'
import { spread } from '@/app/landing/spread'
import { useTranslation } from '@/locale/I18nContext'
import styles from './openingCard.module.css'

type RevealTextProps = {
  text: string
  className: string
  /** When the first pieces start to show, from the tap that breaks the seal. */
  atMs: number
}

/** The pieces start at scattered moments within this time. */
const SCATTER_MS = 600

/**
 * A line that comes into focus piece by piece. Each piece is drawn twice, blurred and sharp, and only their opacity
 * changes: animating a blur itself would make phones redraw every letter on every frame.
 */
export default function RevealText({ text, className, atMs }: RevealTextProps) {
  const { locale } = useTranslation()
  const words = splitForReveal(text, locale)
  const firstPieceOf = words.map((_, index) =>
    words.slice(0, index).reduce((count, { pieces }) => count + pieces.length, 0),
  )

  return (
    <p className={className}>
      {words.map(({ pieces, hasSpaceAfter }, wordIndex) => (
        <Fragment key={wordIndex}>
          <span className={styles.word}>
            {pieces.map((piece, index) => {
              const startsAt = atMs + Math.round(spread(firstPieceOf[wordIndex] + index, 17.17) * SCATTER_MS)

              return (
                <span key={index} className={styles.piece} data-text={piece} style={{ '--at': `${startsAt}ms` } as CSSProperties}>
                  <span>{piece}</span>
                </span>
              )
            })}
          </span>
          {hasSpaceAfter && ' '}
        </Fragment>
      ))}
    </p>
  )
}
