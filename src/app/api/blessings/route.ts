import { photoListRoute } from '@/app/api/photoListRoute'
import { blessingsEnabled } from '@/app/blessings/flag'
import { fetchBlessings } from '@/app/blessings/usecase'

/** Every handwritten blessing, newest first. */
export const GET = photoListRoute({ isEnabled: blessingsEnabled, fetchList: fetchBlessings })
