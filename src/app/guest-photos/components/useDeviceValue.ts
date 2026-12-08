'use client'

import { useCallback, useSyncExternalStore } from 'react'

const CHANGE_EVENT = 'guest-photos-device-value'

// Used when the browser refuses storage, such as some private windows, so the page still works for this visit.
const memory = new Map<string, string>()

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? null
  } catch {
    return memory.get(key) ?? null
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(CHANGE_EVENT, onChange)

  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

/** A value kept on this phone between visits. Null before the page has loaded in the browser. */
export function useDeviceValue(key: string): [string | null, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  )
  const setValue = useCallback(
    (next: string) => {
      try {
        window.localStorage.setItem(key, next)
      } catch {
        memory.set(key, next)
      }
      window.dispatchEvent(new Event(CHANGE_EVENT))
    },
    [key],
  )

  return [value, setValue]
}
