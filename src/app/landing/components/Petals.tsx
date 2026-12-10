import type { CSSProperties } from 'react'
import styles from './envelope.module.css'

const PETAL_COUNT = 16
const MAX_DELAY_MS = 1800
const MAX_FALL_MS = 4200 + 2600

/** From when the petals start until the last one has landed. */
export const PETALS_RUN_MS = MAX_DELAY_MS + MAX_FALL_MS

/** A steady spread between 0 and 1 for each petal, the same on every render. */
const spread = (index: number, salt: number) => (Math.sin((index + 1) * salt) + 1) / 2

const PETALS = Array.from({ length: PETAL_COUNT }, (_, index) => ({
  left: `${4 + spread(index, 12.9898) * 92}%`,
  '--size': `${10 + Math.round(spread(index, 78.233) * 9)}px`,
  '--fall-ms': `${4200 + Math.round(spread(index, 37.719) * (MAX_FALL_MS - 4200))}ms`,
  '--petal-delay': `${Math.round(spread(index, 93.989) * MAX_DELAY_MS)}ms`,
  '--sway-ms': `${1400 + Math.round(spread(index, 51.27) * 900)}ms`,
  '--drift': `${Math.round((spread(index, 17.17) - 0.5) * 120)}px`,
  '--spin': `${180 + Math.round(spread(index, 61.1) * 360)}deg`,
})) as CSSProperties[]

/** A light fall of petals over the card as it arrives, drifting on over the overview page; each one runs once. */
export default function Petals() {
  return (
    <div aria-hidden="true" className={styles.petals} data-testid="petals">
      {PETALS.map((style, index) => (
        <span key={index} className={styles.petal} style={style}>
          <i />
        </span>
      ))}
    </div>
  )
}
