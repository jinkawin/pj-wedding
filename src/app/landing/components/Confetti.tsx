import type { CSSProperties } from 'react'
import { spread } from '@/app/landing/spread'
import styles from './envelope.module.css'

const PIECE_COUNT = 48
const MAX_DELAY_MS = 1600
const MIN_FALL_MS = 3000
const MAX_FALL_MS = 5600

/** From when the confetti starts until the last piece has landed. */
export const CONFETTI_RUN_MS = MAX_DELAY_MS + MAX_FALL_MS

/** The envelope's burgundy and gold, with the flowers and the terracotta of the overview page. */
const COLORS = ['#8e2f45', '#dcb35c', '#c4714a', '#a9b6e8', '#e7a3ae', '#9bb08c', '#cdb5e6']

/** Paper strips, squares, dots and thin streamers. */
const SHAPES = [
  { width: 7, height: 13, radius: '1px' },
  { width: 9, height: 9, radius: '1px' },
  { width: 8, height: 8, radius: '50%' },
  { width: 4, height: 17, radius: '2px' },
]

const PIECES = Array.from({ length: PIECE_COUNT }, (_, index) => {
  const { width, height, radius } = SHAPES[index % SHAPES.length]
  const scale = 0.85 + spread(index, 78.233) * 0.4

  return {
    // One piece in each slice of the width, so the whole page is covered without clumps.
    left: `${((index + spread(index, 12.9898)) / PIECE_COUNT) * 100}%`,
    '--width': `${(width * scale).toFixed(1)}px`,
    '--height': `${(height * scale).toFixed(1)}px`,
    '--radius': radius,
    '--color': COLORS[index % COLORS.length],
    '--fall-ms': `${MIN_FALL_MS + Math.round(spread(index, 37.719) * (MAX_FALL_MS - MIN_FALL_MS))}ms`,
    '--delay': `${Math.round(spread(index, 93.989) * MAX_DELAY_MS)}ms`,
    '--flip-ms': `${700 + Math.round(spread(index, 51.27) * 900)}ms`,
    '--drift': `${Math.round((spread(index, 17.17) - 0.5) * 160)}px`,
    '--spin': `${Math.round((spread(index, 61.1) - 0.5) * 720)}deg`,
  }
}) as CSSProperties[]

/** A light fall of confetti over the overview page as it arrives; each piece falls once. */
export default function Confetti() {
  return (
    <div aria-hidden="true" className={styles.confetti} data-testid="confetti">
      {PIECES.map((style, index) => (
        <span key={index} className={styles.confettiPiece} style={style}>
          <i />
        </span>
      ))}
    </div>
  )
}
