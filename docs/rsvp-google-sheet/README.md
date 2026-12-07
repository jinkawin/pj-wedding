# RSVP → Google Sheet

When a guest submits the RSVP form, the website's server sends one row to a
Google Sheet through a small Apps Script web app. The same script also saves
guest invite links from the admin page (see [Invite links tab](#invite-links-tab)).
The script URL and the secret stay on the server; guests' browsers never see them.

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

## Invite links tab

The admin page (`/admin`) can save the guest invite links it makes to the same
sheet. The script adds them to a tab named `Invite links`, one row per link:

| Saved at | Guest name | Language | Link | Elder friendly |
|---|---|---|---|---|

**Language** is the language the link opens in, as a word such as `Thai` or
`Lao`, the same words as the RSVP **Language** column. **Elder friendly** is
`Yes` for links that open the site in larger, plainer text, and `No` for the
rest.

The script creates the tab on the first save. It uses the same script URL and
secret as the RSVPs, so there is nothing new to set up on the website.

If the sheet was set up before invite links existed, paste the new
[`Code.gs`](./Code.gs) and deploy a new version (see below) **before** pressing
**Save to Google Sheet**. The old script does not know about invite links: it
adds one empty row to the `RSVP` tab, and the admin page says the script is out
of date. Delete that empty row if it appears.

A script from before the **Elder friendly** column still saves the links, but
leaves that column out. Deploy the new `Code.gs` to get it; the column is added
at the end, so links saved earlier stay under the right headers.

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

To make links: after deploying the new script, reload the sheet, then use the
**Wedding → Make invite links** menu. Google asks for permission the first time.
Every row with a name on card and no link gets its own link; existing links are
never changed. Run it again whenever you add guests.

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
