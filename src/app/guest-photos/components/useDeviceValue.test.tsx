import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithI18n, type Rendered } from '@/test/renderWithI18n'
import { useDeviceValue } from './useDeviceValue'

let setters: Array<(value: string) => void> = []

function Probe({ storageKey }: { storageKey: string }) {
  const [value, setValue] = useDeviceValue(storageKey)
  setters.push(setValue)

  return <output>{value ?? 'none'}</output>
}

describe('useDeviceValue', () => {
  let rendered: Rendered
  const shown = () => Array.from(rendered.container.querySelectorAll('output')).map((output) => output.textContent)
  const setLatest = (value: string) => act(() => setters[setters.length - 1](value))

  beforeEach(() => {
    localStorage.clear()
    setters = []
  })

  afterEach(() => {
    rendered.unmount()
    vi.restoreAllMocks()
  })

  it('reads what an earlier visit saved', () => {
    localStorage.setItem('k', 'Ploy')
    rendered = renderWithI18n(<Probe storageKey="k" />)

    expect(shown()).toEqual(['Ploy'])
  })

  it('saves a new value for the next visit and shows it everywhere on the page', () => {
    rendered = renderWithI18n(
      <>
        <Probe storageKey="k" />
        <Probe storageKey="k" />
      </>,
    )
    setLatest('Mint')

    expect(localStorage.getItem('k')).toBe('Mint')
    expect(shown()).toEqual(['Mint', 'Mint'])
  })

  it('keeps the value for this visit when the browser refuses storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    rendered = renderWithI18n(<Probe storageKey="private" />)
    setLatest('Ploy')

    expect(shown()).toEqual(['Ploy'])
  })
})
