'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import Petals, { PETALS_RUN_MS } from './Petals'
import styles from './envelope.module.css'

type PetalShowerProps = {
  /** When the first petals start, from the moment this mounts. */
  startAtMs: number
}

/** A fall of petals over the whole screen that never takes a tap, gone once the last petal lands. */
export default function PetalShower({ startAtMs }: PetalShowerProps) {
  const [falling, setFalling] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setFalling(false), startAtMs + PETALS_RUN_MS)

    return () => window.clearTimeout(timer)
  }, [startAtMs])

  if (!falling) return null

  return (
    <div className={styles.petalLayer} style={{ '--petals-at': `${startAtMs}ms` } as CSSProperties}>
      <Petals />
    </div>
  )
}
