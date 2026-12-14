import { photoListRoute } from '@/app/api/photoListRoute'
import { guestPhotosEnabled } from '@/app/guest-photos/flag'
import { fetchWallPhotos } from '@/app/guest-photos/usecase'

/** The approved guest photos. */
export const GET = photoListRoute({ isEnabled: guestPhotosEnabled, fetchList: fetchWallPhotos })
