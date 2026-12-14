import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const readSheetConfig = vi.fn()
const sendBlessingToDrive = vi.fn()

vi.mock('@/libs/googleSheet', () => ({ readSheetConfig }))
vi.mock('@/app/blessings/usecase', () => ({ sendBlessingToDrive }))

const { uploadBlessing } = await import('./actions')

const CONFIG = { url: 'https://script.example/exec', secret: 's3cret' }
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9])

const formWith = (drawing: Blob | string | null) => {
  const formData = new FormData()
  if (drawing !== null) formData.append('drawing', drawing)

  return formData
}

beforeEach(() => {
  readSheetConfig.mockReset().mockReturnValue(CONFIG)
  sendBlessingToDrive.mockReset().mockResolvedValue({ id: 'savedBlessing' })
  vi.stubEnv('DISABLE_PAGE_BLESSINGS', 'false')
})

afterEach(() => vi.unstubAllEnvs())

describe('uploadBlessing', () => {
  it('saves the drawing and gives back the saved blessing', async () => {
    expect(await uploadBlessing(formWith(new Blob([JPEG])))).toEqual({ ok: true, blessing: { id: 'savedBlessing' } })
    expect(sendBlessingToDrive).toHaveBeenCalledWith(JPEG, CONFIG)
  })

  it.each([
    ['nothing', null],
    ['text instead of a file', 'hello'],
    ['a file that is not a JPEG', new Blob(['<svg/>'])],
  ])('refuses %s without calling the script', async (_label, drawing) => {
    expect(await uploadBlessing(formWith(drawing))).toEqual({ ok: false, reason: 'invalid' })
    expect(sendBlessingToDrive).not.toHaveBeenCalled()
  })

  it('never calls the script while the page is turned off', async () => {
    vi.stubEnv('DISABLE_PAGE_BLESSINGS', 'true')

    expect(await uploadBlessing(formWith(new Blob([JPEG])))).toEqual({ ok: false, reason: 'unavailable' })
    expect(sendBlessingToDrive).not.toHaveBeenCalled()
  })

  it('says unavailable when the script does not save the drawing', async () => {
    sendBlessingToDrive.mockResolvedValue(null)

    expect(await uploadBlessing(formWith(new Blob([JPEG])))).toEqual({ ok: false, reason: 'unavailable' })
  })
})
