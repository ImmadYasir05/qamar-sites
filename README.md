# Events by M and H

Website (`/`), digital card (`/card/`) and the client's portal (`/portal/`), on one Netlify project.

- `src/site`, `src/card`, `src/portal`: what people see
- `netlify/functions`: the server. `src/lib`: storage, logins, calendar reading
- Photos, text, dates and requests live in Netlify Blobs, not in this code. Deploying never overwrites them. Deploy previews use separate storage.

## Going live
1. Sign in to Netlify, open the project, go to Deploys, and drop the project zip (or link the project to this branch). Netlify builds it using `netlify.toml`.
2. Open the one-time setup link to create the manager account.
3. In the portal: Account, People, Invite someone. Send the client their private link.

After connecting a custom domain, deploy once more so link previews use the new address.

Locked out of the manager account? Add an environment variable `SETUP_KEY` (24+ random characters), deploy again, and open `/portal/#setup=THAT_KEY` with the same email.

## Testing
`npm install && npm run dev`, then `npm test` in another window (use empty storage: delete `.dev`).
