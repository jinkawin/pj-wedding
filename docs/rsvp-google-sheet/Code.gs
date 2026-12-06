/**
 * RSVP receiver for the wedding website.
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
const MAX_TEXT_LENGTH = 200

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
    getSheet().appendRow([
      new Date(),
      text(body.name),
      text(body.nickname),
      text(body.party),
      Number(body.followersCount) || 1,
      text(body.attendance),
      text(body.language),
      Number(body.childrenCount) || 0,
    ])
  } finally {
    lock.releaseLock()
  }

  return reply({ ok: true })
}

function getSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = spreadsheet.getSheetByName(SHEET_NAME)
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME)
    sheet.appendRow(HEADERS)
    sheet.setFrozenRows(1)
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold')
  }
  // A sheet made by an older version of this script lacks the newer headers.
  const headers = sheet.getRange(1, 1, 1, HEADERS.length)
  if (headers.getValues()[0].some((value) => value === '')) {
    headers.setValues([HEADERS]).setFontWeight('bold')
  }

  return sheet
}

// Guests type these values, so cut them short and stop the sheet from treating
// text such as "=SUM(...)" as a formula.
function text(value) {
  const cleaned = String(value == null ? '' : value).slice(0, MAX_TEXT_LENGTH)

  return /^[=+\-@]/.test(cleaned) ? "'" + cleaned : cleaned
}

function reply(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON)
}
