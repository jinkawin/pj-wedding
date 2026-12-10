import { describe, expect, it } from 'vitest'
import { SCALLOP_PX, flapPath } from '@/app/landing/flapGeometry'

const PHONE = { width: 375, height: 812 }

const arcs = (path: string) => path.match(/A[^A-Z]+/g) ?? []

const endPoints = (path: string) =>
  arcs(path).map((arc) => arc.trim().split(/\s+/).slice(-2).map(Number) as [number, number])

describe('flapPath', () => {
  it('runs the hinge straight along the envelope edge and scallops the two free edges to the tip', () => {
    const path = flapPath('left', PHONE)

    expect(path.startsWith('M0 812 L0 0 ')).toBe(true)
    expect(path.endsWith(' Z')).toBe(true)
    expect(endPoints(path)).toContainEqual([189.8, 406])
    expect(endPoints(path).at(-1)).toEqual([0, 812])
  })

  it('sizes the scallops to the edge, so a longer edge gets more of them', () => {
    const halfDiagonal = Math.hypot(375 * 0.506, 406)
    const phone = arcs(flapPath('left', PHONE)).length
    const tablet = arcs(flapPath('left', { width: 768, height: 1024 })).length

    expect(phone).toBe(2 * Math.round(halfDiagonal / SCALLOP_PX))
    expect(tablet).toBeGreaterThan(phone)
  })

  it('bows every scallop outward, away from the flap', () => {
    for (const side of ['left', 'right', 'top', 'bottom'] as const) {
      for (const arc of arcs(flapPath(side, PHONE))) expect(arc).toMatch(/^A[\d.]+ [\d.]+ 0 0 1 /)
    }
  })

  it('meets the other flaps past the middle, so no gap opens between the tips', () => {
    expect(endPoints(flapPath('right', PHONE))).toContainEqual([185.3, 406])
    expect(endPoints(flapPath('top', PHONE))).toContainEqual([187.5, 414.1])
    expect(endPoints(flapPath('bottom', PHONE))).toContainEqual([187.5, 397.9])
  })
})
