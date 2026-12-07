/**
 * RSVP and invite-link receiver for the wedding website.
 *
 * Paste this whole file into Extensions → Apps Script of the RSVP Google Sheet,
 * set SECRET below to the same value as RSVP_SHEET_SECRET on the website,
 * then deploy it as a web app (see README.md next to this file).
 */

// Must match RSVP_SHEET_SECRET on the website. Keep it private.
const SECRET = 'PASTE_THE_SECRET_HERE'

const SHEET_NAME = 'RSVP'
// New columns go at the end, so rows saved before a column existed stay lined up.
const HEADERS = ['Submitted at', 'Name', 'Nickname', 'Guest side', 'Followers', 'Attendance', 'Language', 'Children']
const INVITE_SHEET_NAME = 'Invite links'
// New columns go last, so rows saved before them keep lining up with their headers.
const INVITE_HEADERS = ['Saved at', 'Guest name', 'Language', 'Link', 'Elder friendly']
const MAX_INVITE_ROWS = 200
const MAX_TEXT_LENGTH = 200
// Links carry the signed name, so a long Thai name makes a link of 500+ characters.
const MAX_LINK_LENGTH = 2000

function doPost(e) {
  let body
  try {
    body = JSON.parse(e.postData.contents)
  } catch (error) {
    return reply({ ok: false, error: 'bad-request' })
  }

  if (SECRET === 'PASTE_THE_SECRET_HERE' || body.secret !== SECRET) {
    return reply({ ok: false, error: 'unauthorized' })
  }

  const lock = LockService.getScriptLock()
  lock.waitLock(10000)
  try {
    return reply(body.type === 'invite-links' ? saveInviteLinks(body.links) : saveRsvp(body))
  } finally {
    lock.releaseLock()
  }
}

function saveRsvp(body) {
  getSheet(SHEET_NAME, HEADERS).appendRow([
    new Date(),
    text(body.name),
    text(body.nickname),
    text(body.party),
    Number(body.followersCount) || 1,
    text(body.attendance),
    text(body.language),
    Number(body.childrenCount) || 0,
  ])

  return { ok: true }
}

// One row per link, written in a single call. The website checks each link before sending it.
function saveInviteLinks(links) {
  const savedAt = new Date()
  const rows = (Array.isArray(links) ? links : []).slice(0, MAX_INVITE_ROWS).map((link) => {
    const { guestName, language, url, elderFriendly } = link || {}

    return [savedAt, text(guestName), text(language), text(url, MAX_LINK_LENGTH), text(elderFriendly)]
  })
  if (rows.length > 0) {
    const sheet = getSheet(INVITE_SHEET_NAME, INVITE_HEADERS)
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, INVITE_HEADERS.length).setValues(rows)
  }

  return { ok: true, saved: rows.length }
}

function getSheet(name, headerNames) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = spreadsheet.getSheetByName(name)
  if (!sheet) {
    sheet = spreadsheet.insertSheet(name)
    sheet.appendRow(headerNames)
    sheet.setFrozenRows(1)
    sheet.getRange(1, 1, 1, headerNames.length).setFontWeight('bold')
  }
  // A sheet made by an older version of this script lacks the newer headers.
  const headers = sheet.getRange(1, 1, 1, headerNames.length)
  if (headers.getValues()[0].some((value) => value === '')) {
    headers.setValues([headerNames]).setFontWeight('bold')
  }

  return sheet
}

// Guests type these values, so cut them short and stop the sheet from treating
// text such as "=SUM(...)" as a formula.
function text(value, maxLength = MAX_TEXT_LENGTH) {
  const cleaned = String(value == null ? '' : value).slice(0, maxLength)

  return /^[=+\-@]/.test(cleaned) ? "'" + cleaned : cleaned
}

function reply(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON)
}
