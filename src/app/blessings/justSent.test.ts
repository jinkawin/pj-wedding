import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { JUST_SENT_KEY, readJustSent, rememberJustSent } from './justSent'

const ids = () => readJustSent().map(({ id }) => id)

beforeEach(() => {
  sessionStorage.clear()
  vi.useFakeTimers()
})

afterEach(() => vi.useRealTimers())

describe('just-sent blessings', () => {
  it('are remembered newest first', () => {
    rememberJustSent({ id: 'firstBlessing' })
    rememberJustSent({ id: 'secondBlessing' })

    expect(ids()).toEqual(['secondBlessing', 'firstBlessing'])
  })

  it('are forgotten after two minutes, so one the couple took down does not come back', () => {
    rememberJustSent({ id: 'firstBlessing' })
    vi.advanceTimersByTime(2 * 60_000)

    expect(ids()).toEqual([])
  })

  it('are empty when the stored value is broken', () => {
    sessionStorage.setItem(JUST_SENT_KEY, '{')

    expect(ids()).toEqual([])
  })
})
