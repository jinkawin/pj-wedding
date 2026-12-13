'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import Confetti, { CONFETTI_RUN_MS } from './Confetti'
import styles from './envelope.module.css'

type ConfettiShowerProps = {
  /** When the first pieces start, from the moment this mounts. */
  startAtMs: number
}

/** A fall of confetti over the whole screen that never takes a tap, gone once the last piece lands. */
export default function ConfettiShower({ startAtMs }: ConfettiShowerProps) {
  const [falling, setFalling] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setFalling(false), startAtMs + CONFETTI_RUN_MS)

    return () => window.clearTimeout(timer)
  }, [startAtMs])

  if (!falling) return null

  return (
    <div className={styles.confettiLayer} style={{ '--confetti-at': `${startAtMs}ms` } as CSSProperties}>
      <Confetti />
    </div>
  )
}
