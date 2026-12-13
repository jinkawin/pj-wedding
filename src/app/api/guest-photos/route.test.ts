import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchWallPhotos = vi.fn()
const readSheetConfig = vi.fn()

vi.mock('@/app/guest-photos/usecase', () => ({ fetchWallPhotos }))
vi.mock('@/libs/googleSheet', () => ({ readSheetConfig }))

const CONFIG = { url: 'https://script.example/exec', secret: 's3cret' }
const MINUTE = 60_000

// The route keeps its cache in the module, so each test loads a fresh copy.
const loadGet = async () => (await import('./route')).GET
const photosFrom = async (get: () => Promise<Response>) => ((await (await get()).json()) as { photos: unknown }).photos

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  fetchWallPhotos.mockReset()
  readSheetConfig.mockReset().mockReturnValue(CONFIG)
  vi.stubEnv('DISABLE_PAGE_GUEST_PHOTOS', 'false')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe('GET /api/guest-photos', () => {
  it('gives an empty wall, without asking the script, when the sheet is not set up', async () => {
    readSheetConfig.mockReturnValue(null)
    const get = await loadGet()

    expect(await photosFrom(get)).toEqual([])
    expect(fetchWallPhotos).not.toHaveBeenCalled()
  })

  it('never asks the script while the page is turned off', async () => {
    vi.stubEnv('DISABLE_PAGE_GUEST_PHOTOS', 'true')
    const get = await loadGet()

    expect(await photosFrom(get)).toEqual([])
    expect(fetchWallPhotos).not.toHaveBeenCalled()
  })

  it('gives the approved photos', async () => {
    fetchWallPhotos.mockResolvedValue([{ id: 'photo-one-id' }])
    const get = await loadGet()

    expect(await photosFrom(get)).toEqual([{ id: 'photo-one-id' }])
    expect(fetchWallPhotos).toHaveBeenCalledWith(CONFIG)
  })

  it('asks the script at most once a minute', async () => {
    fetchWallPhotos.mockResolvedValueOnce([{ id: 'first-list-id' }]).mockResolvedValueOnce([{ id: 'second-list-id' }])
    const get = await loadGet()

    await get()
    vi.advanceTimersByTime(MINUTE - 1)
    expect(await photosFrom(get)).toEqual([{ id: 'first-list-id' }])
    expect(fetchWallPhotos).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(2)
    expect(await photosFrom(get)).toEqual([{ id: 'second-list-id' }])
    expect(fetchWallPhotos).toHaveBeenCalledTimes(2)
  })

  it('keeps the last list when the script cannot be reached', async () => {
    fetchWallPhotos.mockResolvedValueOnce([{ id: 'kept-photo-id' }]).mockResolvedValueOnce(null)
    const get = await loadGet()

    await get()
    vi.advanceTimersByTime(MINUTE + 1)

    expect(await photosFrom(get)).toEqual([{ id: 'kept-photo-id' }])
  })

  it('tries again on the next visit after a failure, instead of caching it', async () => {
    fetchWallPhotos.mockResolvedValueOnce(null).mockResolvedValueOnce([{ id: 'late-photo-id' }])
    const get = await loadGet()

    expect(await photosFrom(get)).toEqual([])
    expect(await photosFrom(get)).toEqual([{ id: 'late-photo-id' }])
  })

  it('tells browsers and CDNs not to cache the list', async () => {
    fetchWallPhotos.mockResolvedValue([])
    const get = await loadGet()

    expect((await get()).headers.get('Cache-Control')).toBe('no-store')
  })
})
