import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { I18nProvider } from '@/locale/I18nContext'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

export type Rendered = { container: HTMLDivElement; rerender: (ui: React.ReactElement) => void; unmount: () => void }

/** Renders inside the app's I18nProvider (English unless the test saved another language). */
export function renderWithI18n(ui: React.ReactElement): Rendered {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root: Root = createRoot(container)
  const rerender = (next: React.ReactElement) => act(() => root.render(<I18nProvider>{next}</I18nProvider>))
  rerender(ui)

  return {
    container,
    rerender,
    unmount: () => {
      act(() => root.unmount())
      container.remove()
    },
  }
}

/** Lets pending promises and the state updates they cause settle. */
export const flush = () => act(async () => {})

export const buttonNamed = (container: HTMLElement, name: string) => {
  const button = Array.from(container.querySelectorAll('button')).find((element) => element.textContent?.trim() === name)
  if (!button) throw new Error(`no button named "${name}"`)

  return button
}
