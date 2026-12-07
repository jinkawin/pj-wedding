'use client'

import { useMemo } from 'react'
import { weddingConfig } from '@/configs/app'
import { formatWeddingDateText } from '@/libs/weddingDateText'
import { useTranslation } from '@/locale/I18nContext'

export function useWeddingDateText() {
  const { locale } = useTranslation()

  return useMemo(() => formatWeddingDateText(new Date(weddingConfig.weddingDate), locale), [locale])
}
