import { MAX_NICKNAME_LENGTH } from '@/app/guest-photos/limits'

/** The guest's nickname with spacing tidied, or null when it is empty or too long. It becomes part of the file name. */
export function readNickname(value: unknown): string | null {
  if (typeof value !== 'string') return null
  // Control characters have no place in a name or a file name.
  const nickname = value.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim()

  return nickname.length > 0 && nickname.length <= MAX_NICKNAME_LENGTH ? nickname : null
}
