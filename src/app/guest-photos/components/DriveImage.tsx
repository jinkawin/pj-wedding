'use client'

import { useState } from 'react'

/**
 * Google serves a Drive file shared "anyone with the link" at both addresses. Neither is an official API,
 * so the second is a fallback for when the first is blocked or rate limited.
 */
export const driveImageUrls = (id: string, width: number) => [
  `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${width}`,
  `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w${width}`,
]

type DriveImageProps = { id: string; width: number; alt: string; className?: string; loading?: 'lazy' | 'eager' }

/** A Drive photo that tries the next address when one fails, and disappears when none load. */
export default function DriveImage({ id, width, alt, className, loading }: DriveImageProps) {
  const urls = driveImageUrls(id, width)
  const [attempt, setAttempt] = useState(0)
  if (attempt >= urls.length) return null

  return (
    // eslint-disable-next-line @next/next/no-img-element -- Drive serves the sized image; next/image is unoptimized in this app
    <img
      src={urls[attempt]}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setAttempt((current) => current + 1)}
      className={className}
    />
  )
}
