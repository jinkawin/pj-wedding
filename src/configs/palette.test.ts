import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { palette } from './palette'

const WCAG_AA_NORMAL_TEXT = 4.5
const WHITE = '#FFFFFF'

const channel = (value: number) => {
  const c = value / 255

  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)))

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)

  return (light + 0.05) / (dark + 0.05)
}

const textPairs: [name: string, foreground: string, background: string][] = [
  ['ink on paper', palette.ink, palette.paper],
  ['inkSoft on paper', palette.inkSoft, palette.paper],
  ['muted on paper', palette.muted, palette.paper],
  ['accent on paper', palette.accent, palette.paper],
  ['ink on white', palette.ink, WHITE],
  ['inkSoft on white', palette.inkSoft, WHITE],
  ['muted on white', palette.muted, WHITE],
  ['accent on white', palette.accent, WHITE],
  ['onAccent on accent', palette.onAccent, palette.accent],
  ['onAccent on accentHover', palette.onAccent, palette.accentHover],
]

describe('contrast', () => {
  it('rates black on white 21:1 and a colour on itself 1:1', () => {
    expect(contrast('#000000', WHITE)).toBeCloseTo(21, 5)
    expect(contrast(palette.accent, palette.accent)).toBe(1)
  })

  it('flags the old taupe text colour as failing on paper', () => {
    expect(contrast(palette.taupe, palette.paper)).toBeLessThan(WCAG_AA_NORMAL_TEXT)
  })
})

describe('palette text colours', () => {
  it.each(textPairs)('%s meets WCAG AA for normal text', (_name, foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT)
  })
})

const collectTsxFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) return collectTsxFiles(full)

    return full.endsWith('.tsx') && !full.endsWith('.test.tsx') ? [full] : []
  })

describe('UI files avoid legacy inaccessible palette and uninstalled animation classes', () => {
  const files = [...collectTsxFiles(join(process.cwd(), 'src/app')), ...collectTsxFiles(join(process.cwd(), 'src/components'))]
  const forbidden = ['text-[#A89070]', 'text-[#C4714A]', 'bg-[#C4714A]', 'animate-in']

  it('has no legacy taupe/terracotta text or button fills or animate-in classes', () => {
    const hits = files.flatMap((file) => {
      const content = readFileSync(file, 'utf8')

      return forbidden.filter((token) => content.includes(token)).map((token) => `${file}: ${token}`)
    })
    expect(hits).toEqual([])
  })
})
