const SHEET_TIMEOUT_MS = 10_000

export type SheetConfig = { url: string; secret: string }

/** Server-only: the script URL and the secret let anyone write to the sheet. */
export function readSheetConfig(env: Record<string, string | undefined> = process.env): SheetConfig | null {
  const url = env.RSVP_SHEET_SCRIPT_URL?.trim()
  const secret = env.RSVP_SHEET_SECRET?.trim()

  return url && secret ? { url, secret } : null
}

/** Server-side log, so a broken sheet setup shows up in the hosting logs. Never pass guest details or the secret. */
function logSheetProblem(tag: string, message: string, detail?: unknown) {
  // eslint-disable-next-line no-console -- the only record of a failed save; the project has no logger
  console.error(`[${tag}] ${message}`, ...(detail === undefined ? [] : [detail]))
}

/**
 * Posts one JSON payload, with the secret, to the Google Apps Script web app (docs/rsvp-google-sheet).
 * Returns the script's reply when it answered `{ ok: true, ... }`, or null when it could not be reached or refused.
 * `tag` prefixes the server log lines, such as `rsvp`.
 */
export async function postToSheet(
  payload: Record<string, unknown>,
  config: SheetConfig,
  tag: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Record<string, unknown> | null> {
  try {
    const response = await fetchImpl(config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, secret: config.secret }),
      redirect: 'follow',
      signal: AbortSignal.timeout(SHEET_TIMEOUT_MS),
      cache: 'no-store',
    })
    if (!response.ok) {
      logSheetProblem(tag, `sheet answered with HTTP ${response.status}`)

      return null
    }
    const reply: unknown = await response.json()
    if (typeof reply === 'object' && reply !== null && (reply as { ok?: unknown }).ok === true) {
      return reply as Record<string, unknown>
    }
    logSheetProblem(tag, 'sheet refused the request', reply)

    return null
  } catch (error) {
    logSheetProblem(tag, 'sheet could not be reached', error)

    return null
  }
}
