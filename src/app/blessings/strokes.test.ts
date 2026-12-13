import { describe, expect, it } from 'vitest'
import { PAGE_SIZE, toPagePoint } from './strokes'

describe('toPagePoint', () => {
  const pad = new DOMRect(20, 100, 300, 300)

  it.each([
    ['the top left corner', { clientX: 20, clientY: 100 }, { x: 0, y: 0 }],
    ['the middle', { clientX: 170, clientY: 250 }, { x: PAGE_SIZE / 2, y: PAGE_SIZE / 2 }],
    ['the bottom right corner', { clientX: 320, clientY: 400 }, { x: PAGE_SIZE, y: PAGE_SIZE }],
  ])('maps %s of a small pad onto the full-size page', (_label, pointer, point) => {
    expect(toPagePoint(pointer, pad)).toEqual(point)
  })
})
