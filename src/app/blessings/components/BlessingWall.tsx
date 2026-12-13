'use client'

import type { WallBlessing } from '@/app/blessings/components/useBlessings'
import DriveImage from '@/app/guest-photos/components/DriveImage'
import { useTranslation } from '@/locale/I18nContext'

const IMAGE_WIDTH_PX = 800

/** Every blessing as a paper note. One column on a phone, so the handwriting stays large enough to read. */
export default function BlessingWall({ blessings }: { blessings: WallBlessing[] }) {
  const { t } = useTranslation()
  const alt = t('blessings.imageAlt')

  return (
    <ul className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {blessings.map(({ id, previewUrl }) => (
        <li key={id} className="animate-fadeIn rounded-sm border border-line bg-white p-2 shadow-md">
          <div className="aspect-square">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- a blob URL, which next/image cannot load
              <img src={previewUrl} alt={alt} className="h-full w-full object-contain" />
            ) : (
              <DriveImage id={id} width={IMAGE_WIDTH_PX} alt={alt} loading="lazy" className="h-full w-full object-contain" />
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
