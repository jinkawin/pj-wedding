export const MAX_GUEST_NAME_LENGTH = 100

export function cleanGuestName(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()

  return trimmed.length > 0 && trimmed.length <= MAX_GUEST_NAME_LENGTH ? trimmed : null
}
