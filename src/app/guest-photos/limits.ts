// A server action takes at most 1 MB, so each photo stays under this with room for the rest of the form.
export const MAX_PHOTO_BYTES = 900 * 1024

export const MAX_NICKNAME_LENGTH = 30

// Each phone may send this many photos, so one guest cannot flood the inbox.
export const MAX_SNAPS_PER_DEVICE = 10
