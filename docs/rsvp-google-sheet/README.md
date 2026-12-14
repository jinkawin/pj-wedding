# RSVP → Google Sheet

When a guest submits the RSVP form, the website's server sends one row to a
Google Sheet through a small Apps Script web app. The same script also fills in
short invite links for the guest lists (see
[Short invite links](#short-invite-links-bride-list-and-groom-list-tabs)).
The script URL and the secret stay on the server; guests' browsers never see them.
It also saves guest photos and handwritten blessings to Google Drive (see
[Guest photos](#guest-photos-guest-photos) and [Blessings](#blessings-blessings)).

Each submission adds a new row, so if a guest edits their response, use their
latest row.

## Columns

| Submitted at | Name | Nickname | Guest side | Followers | Attendance | Language | Children |
|---|---|---|---|---|---|---|---|

The script creates a tab named `RSVP` with these headers on the first submission.
A tab made by an older version of the script gets the missing headers added at
the end the next time someone submits.

If the sheet was set up before the **Children** column existed, paste the new
[`Code.gs`](./Code.gs) and deploy a new version (see below). Until then RSVPs
still save, but without the number of children.

**Followers** is `0` for a guest coming alone. Scripts from before this was
allowed save `1` instead, so paste the new [`Code.gs`](./Code.gs) and deploy a
new version.

## Short invite links (bride-list and groom-list tabs)

Short links such as `https://pj-wedding-kappa.vercel.app/i/k7Qm2xPa` come from
two tabs you fill in yourself, `bride-list` and `groom-list`. Row 1 of each is
the header row; every row below it is one guest:

| A | B | C | D | E |
|---|---|---|---|---|
| Name (only for you) | Name on card | Language | Elder flag | Link |

- **Name on card** is what the card says after "Dear". Column A is never shown.
- **Language** is `EN` or `TH`; anything else opens in English.
- **Elder flag** is `TRUE` for the elder-friendly site, `FALSE` (or empty) for
  the normal one. A checkbox works too.
- **Link** is filled in by the script; leave it empty.
- Put `-` as the name on card for a row that gets no link. The script skips
  that row. A link typed into it by hand greets nobody.

To make links, open `/admin`, type the password, and press **Make guest-list
links**. Every row with a name on card and no link gets its own link. Existing
links never change, so press the button again whenever you add guests. The page
says how many links it made, and names any tab it could not find.

The **Wedding → Make invite links** menu in the sheet does the same. Reload the
sheet to see the menu. Google asks for permission the first time you use it.

Before the first use, paste the new [`Code.gs`](./Code.gs) and deploy a new
version (see [Changing the script later](#changing-the-script-later)). A script
from before the button saves the request as an empty row in the `RSVP` tab, and
the admin page says that the script is out of date. Delete that empty row.

When a guest opens their link, the website looks the ID up in these two tabs,
so:

- Fixing a name on card, language or elder flag takes effect the next time the
  guest opens their link. A guest who already opened it keeps the old name on
  later visits without the link, until they open it again.
- Deleting a row, or clearing its link, stops that link greeting the guest;
  they see the normal invitation instead.
- Don't rename the tabs, and keep the columns in this order.

The website needs `INVITE_TOKEN_SECRET` set, as for the admin page's links
([docs/guest-invite-links](../guest-invite-links/README.md#set-up)), on top of
the two RSVP settings. If the script's `SITE_URL` is not the address guests use,
change it before making links.

Older versions of the script saved links from the admin page to an
`Invite links` tab. The script no longer writes to that tab, so you can delete
it.

## Guest photos (`/guest-photos`)

Guests take photos with the camera on the **Guest Photos** page. They type a
nickname first, then the camera opens in 4:3. Each tap of the shutter takes a
1600×1200 JPEG (about 300 KB) and sends it straight away; the same script saves
it to your Google Drive. There is no way to pick photos from the phone's
gallery, and each phone can send at most 10. Nothing shows on the site until you
approve it:

- Uploads land in an **inbox** folder that only you can see.
- The page shows, in random order, only the photos in a **wall** folder.
- To approve a photo, move it from the inbox to the wall folder in Google Drive.
  To take one down, move it out or delete it. The site catches up within about
  two minutes.

Each file is named `[nickname]_[timestamp].jpg` in Bangkok time, for example
`Ploy_20261208-204150.jpg`, so sorting the inbox by name groups each guest.

The page has two views: **Wall**, a grid of polaroids where one photo changes
every few seconds, and **Slideshow**, one photo at a time for a TV or projector
at the reception (press **Full screen**).

### Turning it on

Until these steps are done, keep the page off with
`DISABLE_PAGE_GUEST_PHOTOS` = `true`; without that setting it shows. Do them in order: a script deployed
before the photo code takes a photo request for an RSVP and adds an empty row to
the `RSVP` tab.

1. **Make two folders** in Google Drive, for example `Wedding photos – inbox`
   and `Wedding photos – wall`. Leave both private; the script makes each photo
   in the wall folder viewable by link when it shows it.
2. **Copy each folder's ID**: open the folder; the ID is the last part of the
   address, after `/folders/`.
3. **Update the script.** Paste the new [`Code.gs`](./Code.gs), keep your
   `SECRET`, and set `PHOTO_INBOX_FOLDER_ID` and `PHOTO_WALL_FOLDER_ID`. Save.
4. **Allow Drive.** The script now needs Drive as well as the sheet. In the
   Apps Script editor pick `authorizePhotos` in the function menu and press
   **Run**. When Google asks for permission, tick **Select all**, so the script
   may add files and not only read them. The log should end with
   `Drive access works for both photo folders.`
5. **Deploy a new version** (see [Changing the script later](#changing-the-script-later)),
   so the URL stays the same.
6. **Turn the page on.** In Vercel set `DISABLE_PAGE_GUEST_PHOTOS` = `false`, then
   redeploy. For local development put the same line in `.env.local`.

Take a test photo on `/guest-photos`, check it appears in the inbox folder,
move it to the wall folder, and reload the page after a minute or two.

### Good to know

- **Storage.** Photos count against your Google Drive storage; 1,000 photos is
  about 300 MB.
- **Who can upload.** Anyone who opens the page can take photos. The 10-photo
  limit is kept on the phone, so clearing the browser's data resets it. That is
  why nothing shows until you approve it.
- **How the site shows photos.** It uses Google's thumbnail addresses for files
  shared by link. They are not an official API, so if Google changes them,
  photos stop appearing; uploads keep working, and the files stay in Drive.
- **Many guests at once.** Apps Script runs about 30 requests at a time for one
  account, so at a busy moment a guest may see "could not be sent" and need to
  try again. The wall list is cached for a minute, so walls left open on many
  phones do not add up.

## Blessings (`/blessings`)

Guests write a blessing by hand, with a finger or the mouse, on a square sheet.
**Send blessing** saves it as a 1200×1200 JPEG, such as
`Blessing_20261208-204150.jpg`, in one folder of your Google Drive.

**Every blessing shows to all guests straight away**; there is no approval step
as there is for guest photos. The guest who wrote it sees it at once, and others
within about two minutes. To take one down, delete the file or move it out of
the folder.

### Turning it on

Until these steps are done, keep the page off with
`DISABLE_PAGE_BLESSINGS` = `true`; without that setting it shows. Do them in order: an older script
takes a blessing for an RSVP and adds an empty row to the `RSVP` tab.

1. **Copy the folder's ID**: open the folder; the ID is the last part of the
   address, after `/folders/` and before any `?`. The Google account that runs
   the script must be able to add files to it. If you share the folder by link,
   share it as **Viewer**, so that strangers cannot add or delete files.
2. **Update the script.** Paste the new [`Code.gs`](./Code.gs), put back your
   `SECRET` and your two photo folder IDs, and set `BLESSING_FOLDER_ID`. Save.
   Keep the ID out of the file in this repository, which is public.
3. **Check Drive access.** In the Apps Script editor pick `authorizeBlessings`
   in the function menu and press **Run**. The log should end with
   `Drive access works for the blessings folder.`
4. **Deploy a new version** (see [Changing the script later](#changing-the-script-later)).
5. **Turn the page on.** In Vercel set `DISABLE_PAGE_BLESSINGS` = `false`, then
   redeploy. For local development put the same line in `.env.local`.

The page shows at most 500 blessings.

## Set up (about 5 minutes)

1. **Make a secret.** Any long random text, for example the output of
   `openssl rand -hex 24`. You will paste it in two places.
2. **Add the script to the sheet.** Open the Google Sheet → **Extensions → Apps Script**.
   Replace everything in `Code.gs` with [`Code.gs`](./Code.gs) from this folder.
   Change `PASTE_THE_SECRET_HERE` to your secret, then save.
3. **Deploy it.** **Deploy → New deployment** → type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**

   Click **Deploy**, allow the permissions Google asks for, and copy the
   **Web app URL** (it ends in `/exec`).
4. **Tell the website.** In Vercel → the project → **Settings → Environment Variables**, add:
   - `RSVP_SHEET_SCRIPT_URL` = the Web app URL
   - `RSVP_SHEET_SECRET` = the same secret as in the script

   Then redeploy. For local development, put the same two lines in `.env.local`
   (it is ignored by git).
5. **Check the time zone.** In the sheet, **File → Settings → Time zone** should be
   `(GMT+07:00) Bangkok` so "Submitted at" shows Thai time.

Submit a test RSVP on the site and check that a row appears.

## Changing the script later

After editing `Code.gs`, use **Deploy → Manage deployments → Edit (pencil) →
Version: New version → Deploy**. This keeps the same URL. A *new* deployment
would get a new URL, and you would need to update `RSVP_SHEET_SCRIPT_URL`.
