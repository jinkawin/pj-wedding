import { act } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { SEATING_TABLES } from '@/data/seatingData'
import en from '@/locale/en/translations.json'
import { flush, renderWithI18n, type Rendered } from '@/test/renderWithI18n'

const { default: SeatingPage } = await import('./page')

describe('SeatingPage', () => {
  let rendered: Rendered

  afterEach(() => {
    rendered.unmount()
  })

  it('renders tables as semantic buttons with aria-pressed and renames Welcome Bar to Welcome Drinks', async () => {
    rendered = renderWithI18n(<SeatingPage />)
    await flush()

    const text = rendered.container.textContent ?? ''
    expect(text).toContain(en.seating.facilityDrinks)
    expect(text).not.toContain('Welcome Bar')

    const table1Btn = rendered.container.querySelector(`button[aria-label^="${SEATING_TABLES[0].name}"]`) as HTMLButtonElement
    const table2Btn = rendered.container.querySelector(`button[aria-label^="${SEATING_TABLES[1].name}"]`) as HTMLButtonElement
    expect(table1Btn.getAttribute('aria-pressed')).toBe('true')
    expect(table2Btn.getAttribute('aria-pressed')).toBe('false')

    act(() => table2Btn.click())
    expect(table1Btn.getAttribute('aria-pressed')).toBe('false')
    expect(table2Btn.getAttribute('aria-pressed')).toBe('true')
  })

  it('wraps the floor plan in a scrollable container and scales inner dimensions on zoom', async () => {
    rendered = renderWithI18n(<SeatingPage />)
    await flush()

    const scrollBox = rendered.container.querySelector('[data-testid="floor-plan-scroll"]') as HTMLElement
    expect(scrollBox.className).toContain('overflow-auto')

    const zoomIn = rendered.container.querySelector(`button[aria-label="${en.seating.zoomIn}"]`) as HTMLButtonElement
    act(() => zoomIn.click())

    const inner = scrollBox.firstElementChild as HTMLElement
    expect(inner.style.width).toBe('115%')
    expect(inner.style.transform).toBe('')
  })
})
