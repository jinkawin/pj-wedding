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

// Short invite links (/i/<id>) come from the guest-list tabs. Row 1 of each is the header row.
// Columns: A name (only for you), B name on the card, C language (EN or TH), D elder flag (TRUE/FALSE), E link.
const SITE_URL = 'https://pj-wedding-kappa.vercel.app'
const GUEST_SHEET_NAMES = ['bride-list', 'groom-list']
const GUEST_COLUMNS = { nameOnCard: 2, language: 3, elder: 4, link: 5 }
// No look-alike characters (0/O, 1/l/I), so an ID read aloud cannot be mistaken.
const INVITE_ID_ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const INVITE_ID_LENGTH = 8
const INVITE_ID_PATTERN = /\/i\/([A-Za-z0-9]+)\s*$/

// Guest photos (/guest-photos). Uploads land in the private inbox folder; the wall shows only the photos you
// move into the wall folder. The IDs are the last part of each folder's Drive URL.
const PHOTO_INBOX_FOLDER_ID = 'PASTE_INBOX_FOLDER_ID'
const PHOTO_WALL_FOLDER_ID = 'PASTE_WALL_FOLDER_ID'
const MAX_PHOTO_BYTES = 2 * 1024 * 1024
const MAX_WALL_PHOTOS = 500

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

  // Lookups only read, so they never wait for a save to finish.
  if (body.type === 'invite-lookup') return reply(lookupInvite(body.id))
  // Photos never touch the sheet, so they skip the lock and many guests can upload at once.
  if (body.type === 'photo-upload') return reply(savePhoto(body))
  if (body.type === 'photo-list') return reply(listWallPhotos())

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

// Adds a Wedding menu to the sheet, to fill in links for new guests.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Wedding').addItem('Make invite links', 'makeInviteLinks').addToUi()
}

// Gives every guest row that has a name on the card but no link yet its own short link.
function makeInviteLinks() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  const sheets = GUEST_SHEET_NAMES.map((name) => spreadsheet.getSheetByName(name)).filter(Boolean)
  const usedIds = new Set()
  sheets.forEach((sheet) => guestRows(sheet).forEach((row) => row.id && usedIds.add(row.id)))

  let made = 0
  sheets.forEach((sheet) => {
    guestRows(sheet).forEach((row) => {
      if (!row.nameOnCard || row.link) return
      let id = newInviteId()
      while (usedIds.has(id)) id = newInviteId()
      usedIds.add(id)
      sheet.getRange(row.rowNumber, GUEST_COLUMNS.link).setValue(SITE_URL + '/i/' + id)
      made++
    })
  })
  const missing = GUEST_SHEET_NAMES.filter((name) => !spreadsheet.getSheetByName(name))
  const note = missing.length ? '\nTabs not found: ' + missing.join(', ') : ''
  SpreadsheetApp.getUi().alert(made === 1 ? '1 new link made.' + note : made + ' new links made.' + note)
}

// The guest behind a short link's ID, as the website asks for it on the guest's visit.
function lookupInvite(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9]{1,32}$/.test(id)) return { ok: true, found: false }
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  for (const name of GUEST_SHEET_NAMES) {
    const sheet = spreadsheet.getSheetByName(name)
    const row = sheet && guestRows(sheet).find((guest) => guest.id === id)
    if (row) {
      return { ok: true, found: true, nameOnCard: row.nameOnCard, language: row.language, elder: row.elder }
    }
  }

  return { ok: true, found: false }
}

function guestRows(sheet) {
  const lastRow = sheet.getLastRow()
  if (lastRow < 2) return []

  return sheet
    .getRange(2, 1, lastRow - 1, GUEST_COLUMNS.link)
    .getValues()
    .map((values, index) => {
      const link = String(values[GUEST_COLUMNS.link - 1]).trim()
      const match = link.match(INVITE_ID_PATTERN)
      const elder = values[GUEST_COLUMNS.elder - 1]

      return {
        rowNumber: index + 2,
        nameOnCard: String(values[GUEST_COLUMNS.nameOnCard - 1]).trim(),
        language: String(values[GUEST_COLUMNS.language - 1]).trim().toLowerCase(),
        elder: elder === true || String(elder).trim().toLowerCase() === 'true',
        link,
        id: match ? match[1] : '',
      }
    })
}

// Random bytes come from Google's UUIDs, which are made for being unguessable.
function newInviteId() {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid())
  let id = ''
  for (let i = 0; i < INVITE_ID_LENGTH; i++) {
    id += INVITE_ID_ALPHABET[(bytes[i] + 256) % INVITE_ID_ALPHABET.length]
  }

  return id
}

// Saves one guest photo, already shrunk to a JPEG by the website, in the inbox folder.
function savePhoto(body) {
  if (PHOTO_INBOX_FOLDER_ID.indexOf('PASTE_') === 0) return { ok: false, error: 'photos-not-set-up' }
  let bytes
  try {
    bytes = Utilities.base64Decode(String(body.image || ''))
  } catch (error) {
    return { ok: false, error: 'bad-request' }
  }
  const isJpeg = bytes.length > 3 && bytes[0] === -1 && bytes[1] === -40 && bytes[2] === -1
  if (!isJpeg || bytes.length > MAX_PHOTO_BYTES) return { ok: false, error: 'bad-request' }

  // Saved as [nickname]_[timestamp].jpg, such as Ploy_20261208-204150.jpg, so a folder sorted by name groups each guest.
  const uploader = text(body.uploader, 30).replace(/[\\/:*?"<>|]/g, '').trim() || 'Guest'
  const name = uploader + '_' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMdd-HHmmss') + '.jpg'
  const file = DriveApp.getFolderById(PHOTO_INBOX_FOLDER_ID).createFile(Utilities.newBlob(bytes, 'image/jpeg', name))
  file.setDescription('Uploaded by ' + uploader)

  return { ok: true }
}

// Run once from the editor: asks Google for full Drive access, then proves it by saving and binning a test file.
function authorizePhotos() {
  const test = DriveApp.getFolderById(PHOTO_INBOX_FOLDER_ID).createFile('permission test.txt', 'safe to delete')
  test.setTrashed(true)
  DriveApp.getFolderById(PHOTO_WALL_FOLDER_ID).getName()
  Logger.log('Drive access works for both photo folders.')
}

// The IDs of the photos in the wall folder. Each is made viewable by link, so moving a photo in is all approval takes.
function listWallPhotos() {
  if (PHOTO_WALL_FOLDER_ID.indexOf('PASTE_') === 0) return { ok: true, photos: [] }
  const files = DriveApp.getFolderById(PHOTO_WALL_FOLDER_ID).getFiles()
  const photos = []
  while (files.hasNext() && photos.length < MAX_WALL_PHOTOS) {
    const file = files.next()
    if (file.getMimeType().indexOf('image/') !== 0) continue
    if (file.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW)
    }
    photos.push(file.getId())
  }

  return { ok: true, photos: photos }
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
