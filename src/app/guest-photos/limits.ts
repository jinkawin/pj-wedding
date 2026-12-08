/**
 * Server actions accept at most 1 MB per request (the Next.js default), so a photo stays under this,
 * leaving room for the rest of the form. The browser shrinks photos to fit; the server refuses anything bigger.
 */
export const MAX_PHOTO_BYTES = 900 * 1024
