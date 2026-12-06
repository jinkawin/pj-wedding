# Guest invite links

Each guest can get their own link to the invitation. When they open it, the
card that rises from the envelope starts with "Dear <their name>" (in Thai,
Chinese or Japanese if they switch language). Without a link, or with a broken
one, the site looks exactly as it always has.

The name travels inside the link, signed with a secret that only the server
knows, so nobody can change the name in a link and still have it show.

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

## Make a link

1. Open `/admin` on the site (for example `https://<your-site>/admin`).
2. Type the admin password and the guest's name, then press **Generate link**.
3. Press **Copy** and paste the link into your message to the guest, or press
   **Open** to see what they will see.

The password stays filled in, so you can make links for many guests in a row.
The page lists every link made since it was opened; reloading clears the list,
but the links themselves keep working.

## Good to know

- Links do not expire.
- Changing `INVITE_TOKEN_SECRET` makes every link sent so far stop showing the
  name. Those guests still see the normal invitation.
- Names can be up to 100 characters. Anyone who has the link can read the name
  inside it, so put only the name there.
- `/admin` is hidden from search engines, but its safety is the password. Keep
  it long and do not share it.
