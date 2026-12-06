'use server'

import { logRsvpProblem, parseRsvp, sendRsvpToSheet, type RsvpResult } from '@/app/register/usecase'
import { readSheetConfig } from '@/libs/googleSheet'

export async function submitRsvp(raw: unknown): Promise<RsvpResult> {
  const rsvp = parseRsvp(raw)
  if (!rsvp) return { ok: false, reason: 'invalid' }

  const config = readSheetConfig()
  if (!config) {
    logRsvpProblem('sheet is not set up: add RSVP_SHEET_SCRIPT_URL and RSVP_SHEET_SECRET (docs/rsvp-google-sheet)')

    return { ok: false, reason: 'unavailable' }
  }

  return (await sendRsvpToSheet(rsvp, config)) ? { ok: true } : { ok: false, reason: 'unavailable' }
}
