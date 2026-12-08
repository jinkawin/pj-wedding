'use client'

import { useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { shareGuestPhoto } from '@/app/guest-photos/sharePhoto'
import { useTranslation } from '@/locale/I18nContext'

const MAX_FILES_AT_ONCE = 10

type UploadState =
  | { kind: 'idle' }
  | { kind: 'sending'; done: number; total: number }
  | { kind: 'sent'; failed: number }

export default function PhotoUploader() {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<UploadState>({ kind: 'idle' })

  const sendFiles = async (files: File[]) => {
    const batch = files.slice(0, MAX_FILES_AT_ONCE)
    let failed = 0
    for (const [index, file] of batch.entries()) {
      setState({ kind: 'sending', done: index, total: batch.length })
      if (!(await shareGuestPhoto(file)).ok) failed++
    }
    setState({ kind: 'sent', failed })
  }

  const isSending = state.kind === 'sending'

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ''
          if (files.length > 0) void sendFiles(files)
        }}
      />
      <button
        type="button"
        disabled={isSending}
        onClick={() => inputRef.current?.click()}
        className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[#C4714A] px-7 font-cormorant text-lg tracking-wide text-[#FAF4EB] shadow-md transition-colors hover:bg-[#A85E38] disabled:opacity-60"
      >
        <Icon name="camera" className="h-5 w-5" />
        {isSending ? t('guestPhotos.sending', { done: state.done + 1, total: state.total }) : t('guestPhotos.share')}
      </button>
      <p role="status" className="min-h-[1.5rem] max-w-sm font-cormorant text-base text-[#5C4033]">
        {state.kind === 'sent' && (state.failed === 0 ? t('guestPhotos.thanks') : t('guestPhotos.failed'))}
      </p>
    </div>
  )
}
