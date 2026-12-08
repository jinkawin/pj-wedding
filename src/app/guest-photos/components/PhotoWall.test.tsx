import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PhotoWall, { MAX_TILES, SWAP_EVERY_MS, refillTiles, swapOneTile } from './PhotoWall'
import { renderWithI18n, type Rendered } from '@/test/renderWithI18n'

const photosNamed = (count: number, prefix = 'photo') =>
  Array.from({ length: count }, (_, index) => ({ id: `${prefix}-${String(index).padStart(6, '0')}` }))

const shownIds = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('img')).map((img) => new URL(img.src).searchParams.get('id'))

describe('refillTiles', () => {
  it('fills an empty wall with up to twelve photos', () => {
    expect(refillTiles([], photosNamed(3))).toEqual(photosNamed(3).map((photo) => photo.id))
    expect(refillTiles([], photosNamed(20))).toHaveLength(MAX_TILES)
  })

  it('keeps tiles that are still approved, in place, and adds new photos after them', () => {
    const [a, b, c] = photosNamed(3).map((photo) => photo.id)

    expect(refillTiles([b, a], [{ id: a }, { id: b }, { id: c }])).toEqual([b, a, c])
  })

  it('drops a photo the couple took off the wall', () => {
    const [a, b] = photosNamed(2).map((photo) => photo.id)

    expect(refillTiles([a, b], [{ id: b }])).toEqual([b])
  })

  it('never shows a photo twice', () => {
    const tiles = refillTiles(['photo-000001'], photosNamed(20))

    expect(new Set(tiles).size).toBe(tiles.length)
  })
})

describe('swapOneTile', () => {
  it('replaces exactly one tile with a photo that was not on the wall', () => {
    const photos = photosNamed(20)
    const tiles = photos.slice(0, MAX_TILES).map((photo) => photo.id)
    const next = swapOneTile(tiles, photos)

    const changed = next.filter((id, index) => id !== tiles[index])
    expect(changed).toHaveLength(1)
    expect(tiles).not.toContain(changed[0])
  })

  it('leaves the wall alone when every photo is already up', () => {
    const photos = photosNamed(4)
    const tiles = photos.map((photo) => photo.id)

    expect(swapOneTile(tiles, photos)).toEqual(tiles)
  })
})

describe('<PhotoWall>', () => {
  let rendered: Rendered

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    rendered.unmount()
    vi.useRealTimers()
  })

  it('shows every photo when there are few, and never changes them', () => {
    rendered = renderWithI18n(<PhotoWall photos={photosNamed(3)} />)
    const before = shownIds(rendered.container)
    act(() => vi.advanceTimersByTime(SWAP_EVERY_MS * 5))

    expect(before).toEqual(photosNamed(3).map((photo) => photo.id))
    expect(shownIds(rendered.container)).toEqual(before)
  })

  it('swaps one photo every few seconds when there are more than fit', () => {
    rendered = renderWithI18n(<PhotoWall photos={photosNamed(20)} />)
    const before = shownIds(rendered.container)
    expect(before).toHaveLength(MAX_TILES)

    act(() => vi.advanceTimersByTime(SWAP_EVERY_MS))
    const after = shownIds(rendered.container)
    expect(after.filter((id, index) => id !== before[index])).toHaveLength(1)
  })

  it('keeps the photos on the wall when the list refreshes with one more', () => {
    const photos = photosNamed(5)
    rendered = renderWithI18n(<PhotoWall photos={photos} />)
    rendered.rerender(<PhotoWall photos={[...photos, { id: 'new-photo-0001' }]} />)

    expect(shownIds(rendered.container)).toEqual([...photos.map((photo) => photo.id), 'new-photo-0001'])
  })

  it('describes each photo for screen readers', () => {
    rendered = renderWithI18n(<PhotoWall photos={photosNamed(1)} />)

    expect(rendered.container.querySelector('img')?.alt).toBe('A photo shared by a guest')
  })
})
