# What is simulated

| Area | In the demonstration | In production |
| --- | --- | --- |
| Data storage | Fictional dataset in the browser's localStorage; reset any time | PostgreSQL (e.g. Supabase) with row-level security, backups and retention jobs |
| Sign-in | Fixed user (the founder); "Preview as role" switches permissions locally | Secure authentication with MFA; server-side sessions |
| Permissions | Checked in the browser service layer and reflected in the UI | Enforced on the server for every query and action |
| Payments | Every payment and refund is labelled **Simulated** and created by an explicit demo control | Stripe Checkout / payment links; status only from verified webhooks |
| Invoices | Real calculations and a printable layout; never sent | Sent through the approved email provider; payment links from Stripe |
| Email | Branded previews with placeholders resolved; status "Preview · not sent" | Approved email provider; consent and unsubscribe enforced; transactional and marketing separated |
| WhatsApp and Instagram | Conversations can only be logged manually; posts are planned, not published | Approved WhatsApp Business API and Meta APIs, if the founder wants them |
| Automations | Run inside Command: create tasks, notifications and previews only | Same rules on a server job queue with idempotency keys |
| Website | The public preview at `#/site` reads Command's own data | Sahra & Soul 2.0 calls the public API; publishing triggers revalidation |
| Public forms | Save partial progress and submit into Command locally | The same contracts over HTTPS with rate limiting and spam protection |
| Google Calendar, Jotform, Google Forms, accounting, file storage | Shown as Not connected or Requires configuration | Connected after the founder confirms which tools stay |
| Analytics | Computed from the fictional data; no engagement numbers are invented | Real data plus provider metrics where integrations exist |
| Currency conversion | Fixed demo rates shown in Settings | Settlement rates from the payment provider |
| Documents | Metadata and versions only; no files | Protected storage with signed URLs and permission checks |

## Values that look real but are demo values

- Retreat prices, deposits, capacities and application deadlines (not published on the site).
- Coaching and football membership prices.
- Every person, payment, budget line, room, transport booking and message.
- January and later Fajr Move Club sessions (only the December 2026 schedule is published).
- All Soul Strikers FC and Sahra Academy offerings, which the founder has not confirmed.
