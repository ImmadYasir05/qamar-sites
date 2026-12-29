# Deployment

## Demonstration (current)

The demo is a static build served from the SteepSites `qamar-sites` Netlify project at **/sahra-command/**. The source lives on its own branch so it never disturbs the other client sites.

```bash
npm install
npm test
npm run build                       # dist/ uses relative paths (vite base './')
cp -r dist/* ../qamar-sites/sahra-command/
cd ../qamar-sites && git add sahra-command && git commit -m "Update Sahra Command demo" && git push
```

Netlify publishes the repository root on push, so the app appears at `https://qamar-sites.netlify.app/sahra-command/`. Because routing uses the URL hash, no redirect rules are needed.

To reset the demo for a viewer: account menu → Reset demonstration data. Data lives only in that browser.

## Production (proposed)

1. **Backend:** PostgreSQL (Supabase or similar) with the schema from `src/data/types.ts`, row-level security per role and division, and server functions for every service in `src/services`.
2. **Auth:** managed authentication with MFA for staff.
3. **API:** implement the contracts in [API](API.md); replace the bodies of the service functions with authenticated calls.
4. **Integrations:** Stripe (Checkout and webhooks), the email provider, Google Calendar, and optional Jotform/Google Forms import during transition.
5. **Hosting:** the admin app on its own domain (for example command.sahraandsoul.com) behind authentication; the public site keeps its domain and talks only to the public API.
6. **Environments:** staging with fictional data, production with real data; CI running type checks, tests and a build on every change.
7. **Operations:** backups, monitoring, retention jobs and an incident contact.

Nothing in production should start until the founder confirms which current tools (Google Forms, Jotform, Stripe links, WhatsApp) stay and which Command replaces.
