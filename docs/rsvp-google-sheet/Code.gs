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
const MAX_TEXT_LENGTH = 200

// Short invite links (/i/<id>) come from the guest-list tabs. Row 1 of each is the header row.
// Columns: A name (only for you), B name on the card, C language (EN, TH or another site language code),
// D elder flag (TRUE/FALSE), E link.
const SITE_URL = 'https://pj-wedding-kappa.vercel.app'
// The admin page names a tab by its side of the family.
const GUEST_SHEETS_BY_SIDE = new Map([
  ['bride', 'bride-list'],
  ['groom', 'groom-list'],
])
const GUEST_SHEET_NAMES = [...GUEST_SHEETS_BY_SIDE.values()]
const GUEST_COLUMNS = { nameOnCard: 2, language: 3, elder: 4, link: 5 }
// Same limit as MAX_INVITES_PER_BATCH on the website.
const MAX_GUESTS_PER_ADD = 50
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

// Handwritten blessings (/blessings). Every one is shown to all guests as soon as it is sent; delete a file to take
// it down. The ID is the last part of the folder's Drive URL.
const BLESSING_FOLDER_ID = 'PASTE_BLESSING_FOLDER_ID'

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
  if (body.type === 'blessing-upload') return reply(saveBlessing(body))
  if (body.type === 'blessing-list') return reply(listBlessings())

  const lock = LockService.getScriptLock()
  lock.waitLock(10000)
  try {
    if (body.type === 'add-guests') return reply(addGuests(body))
    if (body.type === 'make-invite-links') return reply({ ok: true, ...fillInviteLinks() })
    return reply(saveRsvp(body))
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
    Number(body.followersCount) || 0,
    text(body.attendance),
    text(body.language),
    Number(body.childrenCount) || 0,
  ])

  return { ok: true }
}

// Adds a Wedding menu to the sheet, to fill in links for new guests.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Wedding').addItem('Make invite links', 'makeInviteLinks').addToUi()
}

// The menu's way to fill in links. The admin page's Make guest-list links button runs the same fillInviteLinks.
function makeInviteLinks() {
  const { made, missingTabs } = fillInviteLinks()
  const note = missingTabs.length ? '\nTabs not found: ' + missingTabs.join(', ') : ''
  SpreadsheetApp.getUi().alert((made === 1 ? '1 new link made.' : made + ' new links made.') + note)
}

// Gives every guest row that has a name on the card but no link yet its own short link. Existing links never
// change, so a second run makes none. Each tab's Link column is written in one call, which keeps it fast.
function fillInviteLinks() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  const tabs = guestTabs(spreadsheet)
  const usedIds = usedInviteIds(tabs)

  const needsLink = (guest) => guest.nameOnCard !== '' && guest.link === ''
  let made = 0
  tabs.forEach(({ sheet, guests }) => {
    if (!guests.some(needsLink)) return
    const column = sheet.getRange(2, GUEST_COLUMNS.link, guests.length, 1)
    // Every other cell is written back as it was, formulas included.
    const values = column.getValues()
    const cells = column.getFormulas().map((formula, index) => [formula[0] || values[index][0]])
    guests.forEach((guest, index) => {
      if (!needsLink(guest)) return
      cells[index][0] = newInviteLink(usedIds)
      made++
    })
    column.setValues(cells)
  })

  return { made, missingTabs: GUEST_SHEET_NAMES.filter((name) => !spreadsheet.getSheetByName(name)) }
}

// Adds the admin page's guests below the last row of their side's tab, each with a new short link, in one
// write. The website checks the guests first, so anything odd refuses the whole request instead of skipping a guest.
function addGuests(body) {
  const tabName = GUEST_SHEETS_BY_SIDE.get(body.side)
  const guests = Array.isArray(body.guests) ? body.guests : []
  if (!tabName || guests.length === 0 || guests.length > MAX_GUESTS_PER_ADD) return { ok: false, error: 'bad-request' }
  const names = guests.map((guest) => (guest && typeof guest.nameOnCard === 'string' ? guest.nameOnCard.trim() : ''))
  if (names.some((name) => name === '' || name === '-')) return { ok: false, error: 'bad-request' }

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  const sheet = spreadsheet.getSheetByName(tabName)
  if (!sheet) return { ok: false, error: 'missing-tab' }
  const usedIds = usedInviteIds(guestTabs(spreadsheet))
  const links = names.map(() => newInviteLink(usedIds))
  // Columns A to E. The name goes in A as well, so the row reads like the ones typed by hand.
  const rows = guests.map((guest, index) => [
    text(names[index]),
    text(names[index]),
    text(guest.language).toUpperCase(),
    guest.elder === true,
    links[index],
  ])
  // Row 1 stays free for the header, even in an empty tab.
  sheet.getRange(Math.max(sheet.getLastRow(), 1) + 1, 1, rows.length, GUEST_COLUMNS.link).setValues(rows)

  return { ok: true, links: names.map((nameOnCard, index) => ({ nameOnCard, url: links[index] })) }
}

function guestTabs(spreadsheet) {
  return GUEST_SHEET_NAMES.map((name) => spreadsheet.getSheetByName(name))
    .filter(Boolean)
    .map((sheet) => ({ sheet, guests: guestRows(sheet) }))
}

// Every ID already in the guest-list tabs, "-" rows included, so a new link never repeats one.
function usedInviteIds(tabs) {
  const ids = new Set()
  tabs.forEach((tab) => tab.guests.forEach((guest) => guest.id && ids.add(guest.id)))

  return ids
}

// A short link whose ID is not in usedIds yet. The ID joins usedIds, so the next call cannot repeat it.
function newInviteLink(usedIds) {
  let id = newInviteId()
  while (usedIds.has(id)) id = newInviteId()
  usedIds.add(id)

  return SITE_URL + '/i/' + id
}

// The guest behind a short link's ID, as the website asks for it on the guest's visit.
function lookupInvite(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9]{1,32}$/.test(id)) return { ok: true, found: false }
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  for (const name of GUEST_SHEET_NAMES) {
    const sheet = spreadsheet.getSheetByName(name)
    const row = sheet && guestRows(sheet).find((guest) => guest.id === id && guest.nameOnCard)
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
    .map((values) => {
      const nameOnCard = String(values[GUEST_COLUMNS.nameOnCard - 1]).trim()
      const link = String(values[GUEST_COLUMNS.link - 1]).trim()
      const match = link.match(INVITE_ID_PATTERN)
      const elder = values[GUEST_COLUMNS.elder - 1]

      return {
        // "-" marks a guest who gets no link, so it never counts as a name to make a link for or to greet.
        nameOnCard: nameOnCard === '-' ? '' : nameOnCard,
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
  // Saved as [nickname]_[timestamp].jpg, such as Ploy_20261208-204150.jpg, so a folder sorted by name groups each guest.
  const uploader = text(body.uploader, 30).replace(/[\\/:*?"<>|]/g, '').trim() || 'Guest'

  return saveJpeg(PHOTO_INBOX_FOLDER_ID, body.image, uploader)
}

// Saves one handwritten blessing, such as Blessing_20261208-204150.jpg.
function saveBlessing(body) {
  return saveJpeg(BLESSING_FOLDER_ID, body.image, 'Blessing')
}

// Saves a JPEG sent as base64 in a folder, named [label]_[timestamp].jpg in Bangkok time.
function saveJpeg(folderId, image, label) {
  if (folderId.indexOf('PASTE_') === 0) return { ok: false, error: 'photos-not-set-up' }
  let bytes
  try {
    bytes = Utilities.base64Decode(String(image || ''))
  } catch (error) {
    return { ok: false, error: 'bad-request' }
  }
  const isJpeg = bytes.length > 3 && bytes[0] === -1 && bytes[1] === -40 && bytes[2] === -1
  if (!isJpeg || bytes.length > MAX_PHOTO_BYTES) return { ok: false, error: 'bad-request' }

  const name = label + '_' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMdd-HHmmss') + '.jpg'
  const file = DriveApp.getFolderById(folderId).createFile(Utilities.newBlob(bytes, 'image/jpeg', name))
  file.setDescription('Uploaded by ' + label)

  return { ok: true, id: file.getId() }
}

// Run once from the editor: asks Google for full Drive access, then proves it by saving and binning a test file.
function authorizePhotos() {
  checkCanSaveIn(PHOTO_INBOX_FOLDER_ID)
  DriveApp.getFolderById(PHOTO_WALL_FOLDER_ID).getName()
  Logger.log('Drive access works for both photo folders.')
}

// The same check for the blessings folder.
function authorizeBlessings() {
  checkCanSaveIn(BLESSING_FOLDER_ID)
  Logger.log('Drive access works for the blessings folder.')
}

function checkCanSaveIn(folderId) {
  DriveApp.getFolderById(folderId).createFile('permission test.txt', 'safe to delete').setTrashed(true)
}

// The IDs of the photos in the wall folder.
function listWallPhotos() {
  return { ok: true, photos: viewableImages(PHOTO_WALL_FOLDER_ID).map((file) => file.getId()) }
}

// The IDs of the blessings, newest first.
function listBlessings() {
  const files = viewableImages(BLESSING_FOLDER_ID).map((file) => ({ id: file.getId(), savedAt: file.getDateCreated() }))

  return { ok: true, photos: files.sort((a, b) => b.savedAt - a.savedAt).map((file) => file.id) }
}

// The images in a folder. Each is made viewable by link, so being in the folder is all it takes to show on the site.
function viewableImages(folderId) {
  if (folderId.indexOf('PASTE_') === 0) return []
  const files = DriveApp.getFolderById(folderId).getFiles()
  const photos = []
  while (files.hasNext() && photos.length < MAX_WALL_PHOTOS) {
    const file = files.next()
    if (file.getMimeType().indexOf('image/') !== 0) continue
    if (file.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW)
    }
    photos.push(file)
  }

  return photos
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
