# Guest invite links

Each guest can get their own link to the invitation. When they open it, the
card that rises from the envelope starts with "Dear <their name>", in the
language picked for them on the admin page. The rest of the site stays in that
language, and the guest can still switch with the language menu. The overview
page greets them too, every time they come back to it. Without a link, or with
a broken one, the site looks exactly as it always has: in the language the
guest picked on an earlier visit, or English.

The browser remembers the guest after the first visit through their link, so
the overview page, and the card when they later open the plain site address,
still say "Dear <their name>". Visits without the link keep the language the
guest uses now.

The name and the language travel inside the link, signed with a secret that
only the server knows, so nobody can change either in a link and still have it
show.

## Set up

1. **Make a secret.** Run `openssl rand -base64 48` and copy the output.
2. **Pick an admin password.** Any long password; `openssl rand -base64 12`
   works.
3. **Tell the website.** In Vercel → the project → **Settings → Environment
   Variables**, add:
   - `INVITE_TOKEN_SECRET` = the secret (at least 32 characters)
   - `ADMIN_PASSWORD` = the admin password

   Then redeploy. For local development, put the same two lines in `.env.local`
   (it is ignored by git).

## Short links from the guest-list tabs

Instead of the admin page, you can list guests in the `bride-list` and
`groom-list` tabs of the RSVP sheet and get short links such as
`/i/k7Qm2xPa`, which stay about 45 characters long whatever the name. See
[docs/rsvp-google-sheet](../rsvp-google-sheet/README.md#short-invite-links-bride-list-and-groom-list-tabs).
Links from the admin page keep working.

## Make links

1. Open `/admin` on the site (for example `https://<your-site>/admin`).
2. Type the admin password and a guest's name, and pick the language their
   link opens in (English unless you change it). Press **+ Add another name**
   for each next guest, up to 50 at once; a new row starts in the language of
   the row above, which suits a family typed together. **Remove** takes a row
   away; empty rows are skipped.

   Tick **Elder-friendly** for a guest who needs it, such as a grandparent.
   Their link opens the whole site in larger, plainer text: everything grows
   by a quarter, the thin serif becomes Google Sans, pale text turns dark, and
   the RSVP answers stack into wide buttons. The couple's names keep their
   script. A new row starts unticked.
3. Press **Generate links**. Each guest gets their own link.
4. Press **Copy** and paste a link into your message to that guest, or press
   **Open** to see what they will see.
5. Press **Save to Google Sheet** to keep the names, languages, elder-friendly
   choices and links in the
   `Invite links` tab of the RSVP sheet. Each link shows **Saved** once it is
   there, and the button saves only links that are not saved yet. This needs
   the RSVP sheet set up and its script up to date
   ([docs/rsvp-google-sheet](../rsvp-google-sheet/README.md#invite-links-tab)).

The password stays filled in, so you can make more batches in a row. The page
lists every link made since it was opened; reloading clears the list, but the
links themselves keep working. Save them to the sheet first if you want a copy.

## Good to know

- Links do not expire. The browser forgets the guest a month after the
  wedding (10 August 2027).
- Opening a different guest's link on the same phone replaces the remembered
  name with the new one, and its elder-friendly choice with the new link's.
  A broken link changes nothing.
- Links made before the elder-friendly choice existed open the site as usual.
- Links made before links carried a language open in English, even for a
  guest who picked another language on an earlier visit. The name still shows.
- Changing `INVITE_TOKEN_SECRET` makes every link sent so far stop showing the
  name, and browsers stop greeting guests they remembered. Those guests still
  see the normal invitation.
- Names can be up to 100 characters. Anyone who has the link can read the name
  inside it, so put only the name there.
- `/admin` is hidden from search engines, but its safety is the password. Keep
  it long and do not share it.
