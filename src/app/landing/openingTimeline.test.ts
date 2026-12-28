import { describe, expect, it } from 'vitest'
import { OPENING_TIMELINE, coverScale } from '@/app/landing/openingTimeline'

describe('OPENING_TIMELINE', () => {
  it('completes the card sequence within 7.5 to 8.5 seconds', () => {
    expect(OPENING_TIMELINE.openAt).toBeGreaterThanOrEqual(7500)
    expect(OPENING_TIMELINE.openAt).toBeLessThanOrEqual(8500)
    expect(OPENING_TIMELINE.tellingAt).toBeLessThan(OPENING_TIMELINE.welcomeLeavesAt)
    expect(OPENING_TIMELINE.welcomeLeavesAt).toBeLessThan(OPENING_TIMELINE.dateAt)
    expect(OPENING_TIMELINE.dateAt).toBeLessThan(OPENING_TIMELINE.openAt)
  })
})

describe('coverScale', () => {
  it.each([
    ['a phone, where the envelope is the screen', { width: 390, height: 750 }, { width: 390, height: 750 }],
    ['a desktop, where it is a tall envelope on a wide table', { width: 412, height: 736 }, { width: 1280, height: 800 }],
    ['a tall, narrow window', { width: 300, height: 400 }, { width: 400, height: 1200 }],
  ])('grows the card past every edge of %s', (_name, stage, screen) => {
    const scale = coverScale(stage, screen)

    expect(stage.width * scale).toBeGreaterThan(screen.width * 1.1)
    expect(stage.height * scale).toBeGreaterThan(screen.height * 1.1)
  })
})
