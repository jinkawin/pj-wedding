import { describe, expect, it } from 'vitest'
import { coverScale } from '@/app/landing/openingTimeline'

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
