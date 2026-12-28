import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/locale/en/translations.json'
import { flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'

const { default: BlessingPad } = await import('./BlessingPad')

describe('BlessingPad', () => {
  let rendered: Rendered

  const canvas = () => rendered.container.querySelector('canvas') as HTMLCanvasElement
  const button = (label: string) =>
    Array.from(rendered.container.querySelectorAll('button')).find((b) => b.textContent?.trim() === label)!

  const drawStroke = () => {
    const el = canvas()
    const fire = (type: string, clientX: number, clientY: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, clientY })
      Object.defineProperty(event, 'pointerId', { value: 1 })
      el.dispatchEvent(event)
    }
    act(() => {
      fire('pointerdown', 20, 20)
      fire('pointermove', 80, 80)
      fire('pointerup', 80, 80)
    })
  }

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    Element.prototype.setPointerCapture = vi.fn()
  })

  afterEach(() => {
    rendered.unmount()
    vi.restoreAllMocks()
  })

  it('keeps cleared strokes in an undo slot so Undo restores the pad', async () => {
    rendered = renderWithI18n(<BlessingPad onSent={vi.fn()} />)
    await flush()

    const undo = () => button(en.blessings.undo)
    const clear = () => button(en.blessings.clear)
    const send = () => button(en.blessings.send)

    expect(undo().disabled).toBe(true)
    expect(clear().disabled).toBe(true)
    expect(send().disabled).toBe(true)

    drawStroke()
    expect(undo().disabled).toBe(false)
    expect(clear().disabled).toBe(false)
    expect(send().disabled).toBe(false)

    act(() => clear().click())
    expect(send().disabled).toBe(true)
    expect(clear().disabled).toBe(true)
    expect(undo().disabled).toBe(false)
    expect(rendered.container.querySelector('[role="status"]')?.textContent).toBe(en.blessings.clearedNotice)

    act(() => undo().click())
    expect(send().disabled).toBe(false)
    expect(clear().disabled).toBe(false)
    expect(rendered.container.querySelector('[role="status"]')?.textContent).toBe('')
  })

  it('drops the cleared undo slot when the guest starts writing again', async () => {
    rendered = renderWithI18n(<BlessingPad onSent={vi.fn()} />)
    await flush()

    drawStroke()
    act(() => button(en.blessings.clear).click())
    expect(button(en.blessings.undo).disabled).toBe(false)

    drawStroke()
    act(() => button(en.blessings.undo).click())
    expect(button(en.blessings.send).disabled).toBe(true)
    expect(button(en.blessings.undo).disabled).toBe(true)
  })
})
