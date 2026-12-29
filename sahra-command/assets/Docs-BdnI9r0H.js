import{j as n,h as k,r as x,P as N,E as F,B as D,H as B,am as q,I as C,_ as z}from"./index-tRoKlJ1b.js";const G=`# API contracts: Sahra & Soul 2.0 ↔ Sahra Command

The public website and Command share one data model but two very different surfaces:

- **Public API** (\`/public/v1\`): unauthenticated or member-authenticated, read-mostly, returns only published, public fields.
- **Admin API** (\`/admin/v1\`): staff only, authenticated, every call authorised on the server by role and division.

Nothing below is live. In the demonstration the same logic runs locally (\`workspace.publicApi\` and \`applications.submitPublicForm\`), and the Website module shows the JSON the listing endpoint would return.

## Public endpoints

### GET /public/v1/experiences

Published retreats and events for listings and calendars.

\`\`\`json
[
  {
    "slug": "uplift-our-ummah-bangladesh",
    "title": "Uplift Our Ummah: Bangladesh Retreat",
    "type": "experience",
    "excerpt": "A volunteer retreat in Cox's Bazar…",
    "destination": "Cox's Bazar, Bangladesh",
    "startDate": "2027-03-20",
    "endDate": "2027-04-03",
    "applicationRequired": true,
    "statusLabel": "Applications open",
    "placesLeft": 3,
    "price": { "amount": 245000, "currency": "USD" }
  }
]
\`\`\`

\`placesLeft\` is only included when five or fewer places remain. Never included: participants, applications, internal notes, budgets, contact details, payment data.

### GET /public/v1/experiences/:slug

The listing fields plus \`body\` and, if the itinerary is published, \`itinerary: [{ title, date, blocks: [{ start, end, title, location, note }] }]\`. \`note\` is the participant-facing note only; internal notes never leave Command.

### GET /public/v1/classes?from=&to=

Upcoming Fajr Move Club classes: \`[{ start, location, verified }]\`.

### GET /public/v1/pass-types

\`[{ id, name, price, credits, validity, description }]\`.

### POST /public/v1/partials

Saves progress on a multi-step form so a half-finished application is not lost and staff can see it.

\`\`\`json
{ "formKey": "retreat-application", "partialId": "psub_…", "step": 2, "email": "name@example.com", "answers": { "experience": "uplift-our-ummah-bangladesh" } }
\`\`\`

Response: \`{ "partialId": "psub_…" }\`. Partials expire after the retention period in Settings (30 days by default).

### POST /public/v1/applications

\`\`\`json
{
  "formKey": "retreat-application",
  "experienceSlug": "uplift-our-ummah-bangladesh",
  "partialId": "psub_…",
  "person": { "firstName": "Amira", "lastName": "Hassan", "email": "amira.hassan@example.com", "city": "Annandale", "region": "VA", "newsletter": true },
  "answers": [{ "q": "Why does this experience call to you?", "a": "…" }],
  "captchaToken": "…"
}
\`\`\`

Server behaviour: validate, rate limit, match or create the contact by email, create the application with status \`new\`, convert the partial, emit \`application.submitted\` (automations prepare the confirmation email and review task). Response: \`{ "reference": "APP-1062" }\`. Never returns other people's data.

### POST /public/v1/registrations

Event registration: \`{ experienceSlug, person }\` → \`{ status: "registered" | "waitlisted" }\`. Paid events return a Stripe Checkout session URL instead; the registration is confirmed only by the verified webhook.

### POST /public/v1/passes/checkout

\`{ passTypeId, person }\` → Stripe Checkout URL. The pass becomes \`active\` only when the \`checkout.session.completed\` webhook is verified on the server.

### POST /public/v1/newsletter

\`{ email, firstName?, consent: { marketingEmail: true, source: "website footer" } }\`. Double opt-in recommended.

### Member portal (authenticated member)

- \`GET /public/v1/me/experiences\`: the member's own participations, checklist items marked participant-facing, published itineraries.
- \`GET /public/v1/me/passes\`: own passes and remaining credits.
- \`GET /public/v1/me/resources\`: Academy entitlements and signed, short-lived download links.

## Admin endpoints (examples)

All require a staff session, enforce role permissions and division scope on the server, and write an audit log entry.

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| GET | /admin/v1/contacts?q=&division=&tag= | contacts.read | Paginated; restricted fields excluded |
| POST | /admin/v1/contacts | contacts.write | Duplicate check by email |
| POST | /admin/v1/contacts/:id/merge | contacts.write | Moves all linked records |
| PATCH | /admin/v1/applications/:id/status | applications.write, applications.decide for accept/decline/waitlist | Body \`{ to, note }\`; capacity checked in a transaction |
| POST | /admin/v1/sessions/:id/check-ins | classes.checkin | Unique (session, contact); credit deduction in the same transaction |
| DELETE | /admin/v1/check-ins/:id | classes.checkin | Returns the credit |
| POST | /admin/v1/invoices | finance.write | Totals computed on the server |
| GET | /admin/v1/reports/revenue?from=&to=&division= | finance.read | Per currency plus reporting-currency conversion |
| PATCH | /admin/v1/content/:id | marketing.write | Creates a revision |
| POST | /admin/v1/content/:id/publish | website.publish | Triggers the website rebuild/revalidation webhook |
| POST | /admin/v1/automations/:id/test | automations.manage | Dry run, no side effects |

## Webhooks into Command

- \`POST /webhooks/stripe\`: signature verified with the Stripe signing secret; idempotent on event id; the only way a payment becomes \`succeeded\`.
- \`POST /webhooks/jotform\` and Google Forms (via Apps Script): shared-secret verified; mapped to \`POST /public/v1/applications\` semantics so existing forms can keep running during a transition.

## Webhooks out of Command

- \`content.published\` → the public site revalidates the affected pages.
- \`experience.availability_changed\` → the site updates "places left" and waitlist labels.
`,W=`# Architecture

## Overview

Sahra Command is a single-page React 19 + TypeScript application built with Vite. It has no runtime dependencies beyond React. The demonstration runs entirely in the browser against a fictional dataset kept in \`localStorage\`.

\`\`\`
src/
  data/       types.ts (domain model), seed.ts (fictional dataset), db.ts (local demo store)
  services/   the service layer: every read rule and every write goes through here
  ui/         design-system components, charts, icons, record components
  shell/      sidebar, top bar, command palette, notifications, quick create, guided demo, routes
  pages/      one folder per module (overview, community, experiences, applications, calendar, ...)
  public/     the fictional "Sahra & Soul 2.0" public preview and its forms
  styles/     app.css: tokens and components for light and dark mode
tests/        business-rule tests (vitest)
docs/         this documentation (also readable in the app under Documentation)
\`\`\`

## Data model

\`src/data/types.ts\` defines the entities: organisations and divisions, users, roles and permissions, contacts, consent, notes, experiences (retreats, events, Academy experiences), itineraries and activity blocks, applications and partial submissions, participants, rooms, transport, sessions, registrations, attendance, pass types, class passes and pass usage, programmes and coaching clients, football members and equipment, resources, orders and entitlements, invoices, payments, refunds, expenses and discounts, segments, campaigns, email templates and email campaigns, communications, social posts, documents, tasks and projects, automations and automation runs, website content with revisions, inbox threads, notifications, audit logs and activity.

Records reference each other by id. Nothing is copied between modules: a contact's journey, a retreat's participants and the dashboard all read the same records.

Money is always an integer in minor units with a currency. Amounts in different currencies are never added together; reports either list per currency or convert with the explicit demo rate table in Settings.

Times are stored as UTC ISO strings. The organisation time zone is America/New_York; retreats carry their own time zone (Asia/Dhaka, Asia/Riyadh) for itineraries and transport.

## Service layer

Pages never write to the store. They call services in \`src/services\`:

| Service | Responsibility |
| --- | --- |
| core | current user and role, permission checks, audit log, activity, notifications, domain events |
| automations | trigger → conditions → actions engine with idempotency keys and run history |
| contacts | CRM, duplicates and merging, consent, import/export, segments, the unified journey |
| applications | pipeline, decisions (permission-gated), capacity, public form intake and partial submissions |
| experiences | retreats and events, recurrence, conflicts, rescheduling, itineraries, rooms, transport, registrations |
| programmes | Fajr Move Club passes and check-in, coaching, football, Academy resources and access |
| finance | invoices, schedules, simulated payments and refunds, expenses, reporting, forecast |
| workspace | marketing, email personalisation, website content and the public API projection, tasks, inbox, documents, search |
| analytics | periods, dashboard metrics, funnels and trends |

This is the seam for production: replace the bodies of these functions with authenticated API calls (see [API](API.md)) and the interface keeps working.

### Dependent updates

Actions update everything that depends on them, in one place:

- **Accepting an application** creates or reactivates the participant, updates capacity, adds the division to the contact, creates a welcome task, logs activity and audit, and emits \`application.accepted\` for automations.
- **Checking in** records attendance once per person per class, deducts one credit from the best valid pass, writes pass usage, updates the contact's activity and refuses a second check-in. Undo reverses all of it.
- **Recording a simulated payment** updates the invoice balance and instalment schedule, ticks the participant's deposit or balance checklist item and confirms a pending participant.
- **Editing website content** linked to an experience updates the experience, so listings, detail pages and the calendar stay consistent.

## Store

\`src/data/db.ts\` keeps one in-memory object, persisted to \`localStorage\` under \`sahra-command:demo-db\`. \`useDB(selector, deps)\` re-renders components when the store changes. **Reset demonstration data** reseeds it. This store is not a backend and must not be used for real data.

## Routing

Hash routing (\`#/community/con_layla\`) so the static build works from any folder without server rewrites. Filters and tabs live in the URL query so views can be shared and the guided demo can deep-link.

## Design system

\`src/styles/app.css\` derives a calm operational palette from the public site (night, paper, sand, olive, rust and gold): warm off-white surfaces, stone neutrals, espresso text, olive and terracotta accents, one restrained colour per division and separate status colours. Inter Tight is used for the interface; Marcellus appears only in the wordmark, emails and the public preview. Light and dark modes, reduced-motion support and print styles for invoices are included.
`,H=`# Guided demonstration

Press **Demo data · Guided tour** in the top bar (or search "guided" in the command palette with ⌘K). A panel walks through eight scenes that tell one story. Each scene has a **Go to this scene** button, and steps tick themselves off as you do them.

Before a meeting, reset the data: account menu (top right) → **Reset demonstration data**.

## The story

1. **Executive overview.** Start on Overview. The "Needs you" queue shows decisions first: Amira Hassan's Bangladesh application, overdue Umrah balances, an email waiting for approval, a blocked task and an automation that could not finish. Use the division switcher (top left) to focus on one division and back.
2. **A retreat application.** Open Amira Hassan's application (APP for Bangladesh). Read her answers and the reviewer's note, then press **Accept**. Only an authorised person can decide. Command then creates her participant record, takes one of 16 places, creates a welcome task and runs the "Participant accepted" automation, which *prepares* (never sends) the acceptance email.
3. **Retreat operations.** Open Uplift Our Ummah. Participants now include Amira with her preparation checklist. Itinerary can be reordered by dragging and previewed as participants would see it (internal notes hidden). Payments and Budget keep USD and BDT separate and convert only "at demo rates". Tasks shows what is left before March.
4. **Fajr Move Club.** Open Check-in on a phone (or the bottom bar). Search "Sara", open Sara Yusuf, see her weekly pass (2 of 4 left), and check her in. Try again: Command refuses, so no second credit is used. Undo gives the credit back.
5. **One person, four divisions.** Open Layla Rahman. Her journey runs from newsletter sign-up, to a farm day, to the Appalachians retreat, to coaching, to an Academy enquiry and application. One person, not four records.
6. **Marketing.** Create a campaign for the Bangladesh retreat, choose the "Retreat alumnae" segment (only people who consented count), create an email from the announcement template and preview it personalised. Nothing is sent.
7. **Website management.** Open the Shenandoah draft in Website, edit the description and publish it. Open the public preview: the listing, detail page and calendar update from the same record. Revision history can restore any version.
8. **Business reporting.** In Analytics, change the period, compare with the previous one, and switch divisions. Every figure is simulated and drills down to its records.

## Other things worth showing

- **Public forms (partial forms):** open the public preview (⌘K → "Open public website preview"), start a retreat application and stop halfway. The half-finished form appears in Applications → Partial submissions. Finish it and the application arrives in the pipeline, matched to the existing contact by email.
- **Role preview:** account menu → Preview as role. As "Read-only viewer", decision and finance buttons disable and explain why.
- **Dark mode:** account menu → Theme.
`,J=`# Deployment

## Demonstration (current)

The demo is a static build served from the SteepSites \`qamar-sites\` Netlify project at **/sahra-command/**. The source lives on its own branch so it never disturbs the other client sites.

\`\`\`bash
npm install
npm test
npm run build                       # dist/ uses relative paths (vite base './')
cp -r dist/* ../qamar-sites/sahra-command/
cd ../qamar-sites && git add sahra-command && git commit -m "Update Sahra Command demo" && git push
\`\`\`

Netlify publishes the repository root on push, so the app appears at \`https://qamar-sites.netlify.app/sahra-command/\`. Because routing uses the URL hash, no redirect rules are needed.

To reset the demo for a viewer: account menu → Reset demonstration data. Data lives only in that browser.

## Production (proposed)

1. **Backend:** PostgreSQL (Supabase or similar) with the schema from \`src/data/types.ts\`, row-level security per role and division, and server functions for every service in \`src/services\`.
2. **Auth:** managed authentication with MFA for staff.
3. **API:** implement the contracts in [API](API.md); replace the bodies of the service functions with authenticated calls.
4. **Integrations:** Stripe (Checkout and webhooks), the email provider, Google Calendar, and optional Jotform/Google Forms import during transition.
5. **Hosting:** the admin app on its own domain (for example command.sahraandsoul.com) behind authentication; the public site keeps its domain and talks only to the public API.
6. **Environments:** staging with fictional data, production with real data; CI running type checks, tests and a build on every change.
7. **Operations:** backups, monitoring, retention jobs and an incident contact.

Nothing in production should start until the founder confirms which current tools (Google Forms, Jotform, Stripe links, WhatsApp) stay and which Command replaces.
`,Y=`# Sahra Command

Sahra Command is a demonstration business operating system for **Sahra & Soul**, prepared by SteepSites for a client discovery meeting with the founder, Ameena Pirzada. It shows how all four divisions could run from one application:

- **Sahra & Soul**: retreats, international travel, wellness and community events
- **Sahra & Strength**: personal training, coaching and Fajr Move Club
- **Soul Strikers FC**: football and community membership (offerings unconfirmed)
- **Sahra Academy**: educational experiences and digital resources (offerings unconfirmed)

> Everything in this demonstration is fictional: people, applications, payments, budgets and messages. Nothing is sent, charged or published. The live sahraandsoul.com site is not connected.

## What is real

Only public facts, checked on sahraandsoul.com on 29 December 2026, are shown as verified (marked **Public details verified** in the app):

| Fact | Source |
| --- | --- |
| Uplift Our Ummah: Bangladesh Retreat, Cox's Bazar, 20 March – 3 April 2027, visa fee about $160 per person | /retreats |
| Umrah 2027: Back to the Beginning, 15–25 January 2027, five nights each in Makkah and Madinah, listed as sold out | /retreats |
| Past retreats: Imaan in Bloom (April 2026), Rooted & Rising (July 2026), A Day at the Farm (September and October 2026), Autumn in the Appalachians (October 2026). Month only; days are placeholders | /retreats |
| Fajr Move Club: about 6:30–7:30 am after Fajr; Sundays Madina Islamic Center, Tuesdays Muslim American Society, Wednesdays McLean Islamic Center, Saturdays Dar Al-Hijrah (December 2026 schedule) | /fajrmoveclub |
| Pass prices as listed: $20 daily (1 class), $60 weekly (up to 4 classes), $100 unlimited monthly | /fajrmoveclub |
| Sahra & Strength 1:1 coaching with Ameena, NASM Certified Personal Trainer; weekly check-ins; community access; applications via Jotform | /personaltraining |

Retreat prices, deposits, capacities and deadlines are **not published**, so the values in the demo are marked as demo values.

## Running it

\`\`\`bash
npm install
npm run dev      # http://localhost:5173
npm test         # 55 checks on the data and business rules
npm run build    # static build in dist/
\`\`\`

## Documents

- [Guided demonstration](DEMO-GUIDE.md)
- [Architecture](ARCHITECTURE.md)
- [API contracts for the public website](API.md)
- [What is simulated](SIMULATED.md)
- [Security and production requirements](SECURITY.md)
- [Deployment](DEPLOYMENT.md)
`,V=`# Security, privacy and production requirements

## Safeguards implemented in the demonstration

- Only fictional people and records. Emails use example.com addresses; phone numbers use the 555 range.
- No passport, ID, medical, health or emergency-contact data is collected or shown anywhere, including the public forms. Places where a real system would need them show a locked "restricted secure workflow" note.
- Permission checks in the service layer for every write (for example \`applications.decide\` for acceptances, \`finance.write\` for simulated payments, \`website.publish\` for publishing), with the UI disabling what a role cannot do. Role preview shows the effect.
- Decisions are never automated. Automations can only create internal tasks, notifications and previews; idempotency keys prevent duplicate runs.
- Attendance is unique per person per class, so credits cannot be deducted twice.
- Different currencies are never added together.
- Consent is stored per contact with source and date; marketing audiences exclude people without consent or who unsubscribed.
- Every important action writes an audit log entry.
- No secret keys exist in the client code. Integrations show honest states and never "Connected".
- The demo pages are marked \`noindex\`.

## Required for production

- **Authentication:** managed provider, MFA for staff, short sessions, device and session management, secure cookies.
- **Authorisation:** server-enforced role and division permissions at the data and action level (row-level security), least privilege, separate finance and restricted-record permissions. Hiding buttons is not security.
- **Tenant isolation** if SteepSites hosts more than one organisation.
- **Validation** of every input on the server; output encoding; protection against XSS, CSRF, SQL injection and mass assignment.
- **Rate limiting and spam protection** on public endpoints (forms, newsletter, check-out).
- **Payments:** Stripe only; no card data touches Command; webhook signatures verified; idempotent handling; refunds through Stripe with an authorised user.
- **Sensitive participant records** (travel documents, health or dietary needs, emergency contacts): only through a specifically approved secure workflow with restricted access, encryption at rest, access logging and a retention and deletion schedule. Records involving minors (if Soul Strikers ever includes them) need safeguarding procedures and additional restrictions.
- **Files:** private storage, signed short-lived URLs, malware scanning, permission checks per file.
- **Secrets** in a secret manager, rotated; never in the browser.
- **Audit logging** stored append-only, with retention.
- **Backups and recovery** tested regularly.
- **Data retention and deletion** workflows (applications, partial submissions, inactive contacts, audit history) configurable in Settings and enforced by scheduled jobs; data subject requests handled.
- **Marketing consent:** double opt-in, unsubscribe links, separation of transactional and marketing messages.
- **Monitoring** for errors and suspicious activity; dependency updates.
`,K=`# What is simulated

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
| Website | The public preview at \`#/site\` reads Command's own data | Sahra & Soul 2.0 calls the public API; publishing triggers revalidation |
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
`,S=/^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/,M=/^(\s*)(`{3,}|~{3,})\s*([\w+-]*)/,_=/^(#{1,6})\s+(.*?)\s*#*\s*$/,L=/^\s{0,3}([-*_])(\s*\1){2,}\s*$/,R=/^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/,b=e=>e.replace(/\t/g,"    ").match(/^ */)[0].length;function E(e){return e.replace(/`([^`]*)`/g,"$1").replace(/!?\[([^\]]*)\]\([^)]*\)/g,"$1").replace(/(\*\*|__)(.*?)\1/g,"$2").replace(/(\*|_)(.*?)\1/g,"$2").replace(/\\(.)/g,"$1").trim()}function U(e){return E(e).toLowerCase().replace(/[^\w\s-]/g,"").trim().replace(/\s+/g,"-")||"section"}function T(e){return _.test(e)||M.test(e)||/^\s*>/.test(e)||L.test(e)||S.test(e)}function A(e){let o=e.trim();o.startsWith("|")&&(o=o.slice(1)),o.endsWith("|")&&!o.endsWith("\\|")&&(o=o.slice(0,-1));const a=[];let t="",c=!1;for(let d=0;d<o.length;d++){const p=o[d];if(p==="\\"&&o[d+1]==="|"){t+="|",d++;continue}if(p==="`"&&(c=!c),p==="|"&&!c){a.push(t.trim()),t="";continue}t+=p}return a.push(t.trim()),a}function Q(e){const o=new Map,a=t=>{const c=o.get(t)??0;return o.set(t,c+1),c?`${t}-${c}`:t};return I(e.replace(/\r\n?/g,`
`).split(`
`),a)}function I(e,o){const a=[];let t=0;const c=e.length;for(;t<c;){const d=e[t];if(!d.trim()){t++;continue}const p=M.exec(d);if(p){const i=p[2],h=[];for(t++;t<c&&!e[t].trim().startsWith(i);)h.push(e[t]),t++;t++,a.push({t:"code",lang:p[3]??"",text:h.join(`
`)});continue}const r=_.exec(d);if(r){a.push({t:"h",level:r[1].length,text:r[2],id:o(U(r[2]))}),t++;continue}if(L.test(d)){a.push({t:"hr"}),t++;continue}if(/^\s*>/.test(d)){const i=[];for(;t<c&&e[t].trim()&&(/^\s*>/.test(e[t])||!T(e[t]));)i.push(e[t].replace(/^\s*> ?/,"")),t++;a.push({t:"quote",blocks:I(i,o)});continue}if(d.includes("|")&&t+1<c&&R.test(e[t+1])&&e[t+1].includes("-")){const i=A(d),h=A(e[t+1]).map(l=>l.startsWith(":")&&l.endsWith(":")?"center":l.endsWith(":")?"right":l.startsWith(":")?"left":void 0);t+=2;const s=[];for(;t<c&&e[t].trim()&&e[t].includes("|");){const l=A(e[t]);s.push(i.map((u,y)=>l[y]??"")),t++}a.push({t:"table",head:i,align:h,rows:s});continue}if(S.exec(d)){const i=X(e,t,o);a.push(i.block),t=i.next;continue}const g=[d.trim()];for(t++;t<c&&e[t].trim()&&!T(e[t])&&!(e[t].includes("|")&&t+1<c&&R.test(e[t+1]));)g.push(e[t].trim()),t++;a.push({t:"p",text:g.join(" ")})}return a}function X(e,o,a){const t=S.exec(e[o]),c=b(t[1]),d=/\d/.test(t[2]),p=[];let r=o;const m=e.length;for(;r<m;){const i=e[r],h=S.exec(i);if(h&&b(h[1])===c&&/\d/.test(h[2])===d){p.push({text:h[3],sub:[]}),r++;continue}if(!i.trim()){let s=r+1;for(;s<m&&!e[s].trim();)s++;const l=s<m?S.exec(e[s]):null;if(s<m&&(b(e[s])>c||l&&b(l[1])===c&&/\d/.test(l[2])===d)){b(e[s])>c&&p.at(-1)?.sub.push(""),r=s;continue}break}if(b(i)>c&&p.length){p.at(-1).sub.push(i),r++;continue}if(p.length&&!T(i)){const s=p.at(-1);s.sub.length?s.sub.push(i):s.text+=" "+i.trim(),r++;continue}break}return{block:{t:"list",ordered:d,start:d&&parseInt(t[2],10)||1,items:p.map(i=>{const h=/^\[( |x|X)\]\s+/.exec(i.text),s=Math.min(...i.sub.filter(l=>l.trim()).map(b),99);return{text:h?i.text.slice(h[0].length):i.text,task:!!h,checked:h?h[1]!==" ":void 0,children:i.sub.length?I(i.sub.map(l=>l.replace(/\t/g,"    ").slice(Math.min(s,b(l)))),a):[]}})},next:r}}function Z(e,o){const a=e.trim();if(/^(https?:|mailto:)/i.test(a))return{kind:"external",to:a};if(a.startsWith("#"))return{kind:"anchor",to:U(decodeURIComponent(a.slice(1)))};const t=/^(?:\.{0,2}\/)*(?:docs\/)?([\w.-]+)\.md(#.*)?$/i.exec(a);return t?{kind:"route",to:`/docs/${t[1].toLowerCase()}`}:/^\/[\w\-/?=&.%]*$/.test(a)?{kind:"route",to:a}:{kind:"none",to:""}}function v(e,o,a="i"){const t=[];let c="",d=0;const p=()=>{c&&(t.push(c),c="")};let r=0;for(;r<e.length;){const m=e[r],g=e.slice(r);if(m==="\\"&&r+1<e.length&&/[\\`*_{}[\]()#+\-.!|<>~]/.test(e[r+1])){c+=e[r+1],r+=2;continue}if(m==="`"){const i=/^`+/.exec(g)[0],h=e.indexOf(i,r+i.length);if(h>0){p(),t.push(n.jsx("code",{children:e.slice(r+i.length,h).trim()},`${a}${d++}`)),r=h+i.length;continue}}if(m==="!"&&e[r+1]==="["){const i=/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/.exec(g);if(i){p(),t.push(n.jsxs("span",{className:"md-img",title:"Images are not loaded in the in-app viewer",children:["[Image: ",i[1]||"untitled","]"]},`${a}${d++}`)),r+=i[0].length;continue}}if(m==="["){const i=/^\[((?:[^\]\\]|\\.)+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/.exec(g);if(i){p();const h=v(i[1],o,`${a}${d}l`),s=Z(i[2]),l=`${a}${d++}`;s.kind==="external"?t.push(n.jsx("a",{href:s.to,target:"_blank",rel:"noopener noreferrer",className:"md-a",children:h},l)):s.kind==="route"?t.push(n.jsx("a",{href:k(s.to),className:"md-a",children:h},l)):s.kind==="anchor"?t.push(n.jsx("a",{href:`#doc-${s.to}`,onClick:u=>{u.preventDefault(),o.onAnchor(s.to)},className:"md-a",children:h},l)):t.push(n.jsx("span",{children:h},l)),r+=i[0].length;continue}}if(m==="<"){const i=/^<((?:https?:\/\/|mailto:)[^>\s]+)>/i.exec(g);if(i){p(),t.push(n.jsx("a",{href:i[1],target:"_blank",rel:"noopener noreferrer",className:"md-a",children:i[1].replace(/^mailto:/i,"")},`${a}${d++}`)),r+=i[0].length;continue}}if((m==="*"||m==="_")&&e[r+1]===m){const i=e.indexOf(m+m,r+2);if(i>r+2){p(),t.push(n.jsx("strong",{children:v(e.slice(r+2,i),o,`${a}${d}b`)},`${a}${d++}`)),r=i+2;continue}}if(m==="~"&&e[r+1]==="~"){const i=e.indexOf("~~",r+2);if(i>r+2){p(),t.push(n.jsx("del",{children:v(e.slice(r+2,i),o,`${a}${d}s`)},`${a}${d++}`)),r=i+2;continue}}if((m==="*"||m==="_")&&e[r+1]&&e[r+1]!==" "&&(m==="*"||!/\w/.test(e[r-1]??""))){let i=r+1;for(;i<e.length&&(i=e.indexOf(m,i),!(i<0||e[i-1]!==" "&&e[i+1]!==m&&(m==="*"||!/\w/.test(e[i+1]??""))));)i++;if(i>r+1){p(),t.push(n.jsx("em",{children:v(e.slice(r+1,i),o,`${a}${d}e`)},`${a}${d++}`)),r=i+1;continue}}c+=m,r++}return p(),t}function P({blocks:e,ctx:o}){return n.jsx(n.Fragment,{children:e.map((a,t)=>n.jsx(ee,{b:a,ctx:o,k:String(t)},t))})}function ee({b:e,ctx:o,k:a}){switch(e.t){case"h":{const t=`h${Math.min(6,e.level)}`;return n.jsxs(t,{id:`doc-${e.id}`,className:`md-h md-h${e.level}`,children:[v(e.text,o,a),e.level>1&&n.jsx("a",{href:`#doc-${e.id}`,className:"md-anchor","aria-label":"Link to this section",onClick:c=>{c.preventDefault(),o.onAnchor(e.id)},children:"#"})]})}case"p":return n.jsx("p",{className:"md-p",children:v(e.text,o,a)});case"code":return n.jsxs("div",{className:"md-code",children:[e.lang&&n.jsx("span",{className:"md-lang",children:e.lang}),n.jsx("pre",{children:n.jsx("code",{children:e.text})})]});case"hr":return n.jsx("hr",{});case"quote":return n.jsx("blockquote",{className:"md-quote",children:n.jsx(P,{blocks:e.blocks,ctx:o})});case"table":return n.jsx("div",{className:"md-table",children:n.jsxs("table",{children:[n.jsx("thead",{children:n.jsx("tr",{children:e.head.map((t,c)=>n.jsx("th",{style:{textAlign:e.align[c]},children:v(t,o,`${a}h${c}`)},c))})}),n.jsx("tbody",{children:e.rows.map((t,c)=>n.jsx("tr",{children:t.map((d,p)=>n.jsx("td",{style:{textAlign:e.align[p]},children:v(d,o,`${a}r${c}c${p}`)},p))},c))})]})});case"list":{const t=e.items.map((c,d)=>n.jsxs("li",{className:c.task?"md-task":void 0,children:[c.task&&n.jsx("input",{type:"checkbox",checked:!!c.checked,readOnly:!0,disabled:!0,"aria-label":c.checked?"Done":"Not done"}),n.jsx("span",{children:v(c.text,o,`${a}l${d}`)}),c.children.length>0&&n.jsx(P,{blocks:c.children,ctx:o})]},d));return e.ordered?n.jsx("ol",{className:"md-list",start:e.start,children:t}):n.jsx("ul",{className:"md-list",children:t})}}}const ne=`
.md { font-size: 14px; line-height: 1.7; color: var(--text); max-width: 760px }
.md > :first-child { margin-top: 0 }
.md-h { position: relative; scroll-margin-top: calc(var(--top) + 16px); letter-spacing: -.01em; line-height: 1.3 }
.md-h1 { font-size: 22px; margin: 0 0 14px; font-weight: 600 }
.md-h2 { font-size: 17px; margin: 30px 0 10px; padding-top: 18px; border-top: 1px solid var(--line) }
.md-h3 { font-size: 14.5px; margin: 22px 0 8px }
.md-h4, .md-h5, .md-h6 { font-size: 13.5px; margin: 18px 0 6px; color: var(--text-2) }
.md-anchor { margin-left: 8px; color: var(--text-3); opacity: 0; font-weight: 400; transition: opacity var(--t) }
.md-h:hover .md-anchor { opacity: 1 }
.md-p { margin: 0 0 12px }
.md-a { color: var(--rust); text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--rust) 35%, transparent); text-underline-offset: 2px }
.md-a:hover { text-decoration-color: currentColor }
.md-list { margin: 0 0 12px; padding-left: 22px } .md-list li { margin: 3px 0 } .md-list li > .md-list { margin: 4px 0 4px }
.md-list li > .md-p { margin: 4px 0 }
.md-task { list-style: none; margin-left: -20px !important } .md-task input { margin-right: 8px; accent-color: var(--olive); vertical-align: -2px }
.md-quote { margin: 0 0 14px; padding: 8px 14px; border-left: 3px solid var(--gold); background: var(--surface-2); border-radius: 0 8px 8px 0; color: var(--text-2) }
.md-quote .md-p:last-child { margin-bottom: 0 }
.md-code { position: relative; margin: 0 0 14px } .md-code pre { margin: 0 } .md-code code { background: none; padding: 0; font-size: 12px }
.md-lang { position: absolute; top: 6px; right: 10px; font-size: 10.5px; color: var(--text-3); font-family: var(--mono) }
.md-table { overflow-x: auto; margin: 0 0 14px; border: 1px solid var(--line); border-radius: 8px }
.md-table table { width: 100%; border-collapse: collapse; font-size: 13px }
.md-table th { text-align: left; font-weight: 600; font-size: 12px; color: var(--text-2); background: var(--surface-2); padding: 8px 12px; border-bottom: 1px solid var(--line) }
.md-table td { padding: 8px 12px; border-bottom: 1px solid var(--line); vertical-align: top } .md-table tr:last-child td { border-bottom: 0 }
.md-img { display: inline-block; padding: 2px 8px; border: 1px dashed var(--line-2); border-radius: 6px; font-size: 12px; color: var(--text-3) }
`,te=Object.assign({"../../../docs/API.md":G,"../../../docs/ARCHITECTURE.md":W,"../../../docs/DEMO-GUIDE.md":H,"../../../docs/DEPLOYMENT.md":J,"../../../docs/README.md":Y,"../../../docs/SECURITY.md":V,"../../../docs/SIMULATED.md":K}),$=["readme","demo-guide","architecture","api","simulated","security","deployment"],se=["README.md","DEMO-GUIDE.md","ARCHITECTURE.md","API.md","SIMULATED.md","SECURITY.md","DEPLOYMENT.md"],f=Object.entries(te??{}).map(([e,o])=>{const a=e.split("/").pop()??e,t=a.replace(/\.md$/i,"").toLowerCase(),c=typeof o=="string"?o:"",d=Q(c),p=d.find(r=>r.t==="h");return{slug:t,file:a,md:c,title:p?E(p.text):a.replace(/\.md$/i,""),blocks:d,words:c.split(/\s+/).filter(Boolean).length}}).sort((e,o)=>{const a=$.indexOf(e.slug),t=$.indexOf(o.slug);return(a<0?99:a)-(t<0?99:t)||e.slug.localeCompare(o.slug)}),ae=`
.doc-wrap { display: grid; grid-template-columns: 220px minmax(0, 1fr) 200px; gap: 28px; align-items: start }
.doc-nav, .doc-toc { position: sticky; top: calc(var(--top) + 16px); max-height: calc(100vh - var(--top) - 32px); overflow-y: auto }
.doc-nav a { display: flex; flex-direction: column; padding: 7px 10px; border-radius: 6px; color: var(--text-2); font-size: 13px; transition: background var(--t), color var(--t) }
.doc-nav a:hover { background: var(--surface-2); color: var(--text) }
.doc-nav a[aria-current='page'] { background: var(--surface-2); color: var(--text); font-weight: 550 }
.doc-nav a .f { font-size: 10.5px; color: var(--text-3); font-family: var(--mono); font-weight: 400 }
.doc-toc .gl, .doc-nav .gl { font-size: 10.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--text-3); padding: 0 10px 6px }
.doc-toc a { display: block; padding: 3px 10px; font-size: 12px; color: var(--text-3); border-left: 2px solid var(--line); line-height: 1.4; transition: color var(--t), border-color var(--t) }
.doc-toc a:hover { color: var(--text) } .doc-toc a.l3 { padding-left: 20px } .doc-toc a.on { color: var(--text); border-left-color: var(--rust) }
.doc-body { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); padding: 28px 32px 36px; min-width: 0 }
.doc-hit { display: block; padding: 8px 10px; border-radius: 6px } .doc-hit:hover { background: var(--surface-2) }
.doc-hit mark { background: var(--gold-soft); color: inherit; border-radius: 2px; padding: 0 1px }
.doc-m { display: none }
@media (max-width: 1200px) { .doc-wrap { grid-template-columns: 200px minmax(0, 1fr) } .doc-toc { display: none } }
@media (max-width: 860px) { .doc-wrap { grid-template-columns: minmax(0, 1fr) } .doc-nav { display: none } .doc-m { display: block; margin-bottom: 12px } .doc-body { padding: 18px 16px 24px } }
`;function O(e){const o=document.getElementById(`doc-${e}`);o&&o.scrollIntoView({behavior:"smooth",block:"start"})}function re({params:e}){const o=(e[0]??"").toLowerCase(),a=f.find(s=>s.slug===o)??f.find(s=>s.slug==="readme")??f[0],[t,c]=x.useState(""),[d,p]=x.useState(""),r=x.useMemo(()=>a?a.blocks.filter(s=>s.t==="h"&&(s.level===2||s.level===3)):[],[a]),m=x.useMemo(()=>({docSlugs:new Set(f.map(s=>s.slug)),onAnchor:O}),[]);x.useEffect(()=>{window.scrollTo?.({top:0}),document.querySelector(".content")?.scrollTo?.({top:0}),p("")},[a?.slug]),x.useEffect(()=>{if(!r.length||typeof IntersectionObserver>"u")return;const s=r.map(u=>document.getElementById(`doc-${u.id}`)).filter(u=>!!u),l=new IntersectionObserver(u=>{const y=u.filter(w=>w.isIntersecting).sort((w,j)=>w.boundingClientRect.top-j.boundingClientRect.top)[0];y&&p(y.target.id.replace(/^doc-/,""))},{rootMargin:"-60px 0px -70% 0px"});return s.forEach(u=>l.observe(u)),()=>l.disconnect()},[r]);const g=x.useMemo(()=>{const s=t.trim().toLowerCase();return s.length<2?[]:f.flatMap(l=>{const u=l.md.toLowerCase().indexOf(s);if(u<0&&!l.title.toLowerCase().includes(s))return[];const y=l.md.toLowerCase().split(s).length-1,w=Math.max(0,u),j=u>=0?l.md.slice(Math.max(0,w-50),w+s.length+70).replace(/[#*`>|_[\]]/g,"").replace(/\s+/g," "):"";return[{d:l,count:y,snippet:j}]})},[t]);if(!f.length)return n.jsxs(n.Fragment,{children:[n.jsx(N,{title:"Documentation",crumbs:[{label:"Documentation"}],sub:"Architecture, security, the public API and what is simulated."}),n.jsx("div",{className:"panel",children:n.jsx(F,{icon:"book",title:"Documentation is being written",body:n.jsxs(n.Fragment,{children:["The viewer reads Markdown files from the project's ",n.jsx("code",{children:"docs"})," folder: ",se.join(", "),". They appear here as soon as they are added."]})})})]});const i=()=>{navigator.clipboard?.writeText(location.href.split("#")[0]+k(`/docs/${a.slug}`)),z("Link copied")},h=s=>{const l=t.trim();if(!l)return s;const u=s.toLowerCase().indexOf(l.toLowerCase());return u<0?s:n.jsxs(n.Fragment,{children:[s.slice(0,u),n.jsx("mark",{children:s.slice(u,u+l.length)}),s.slice(u+l.length)]})};return n.jsxs(n.Fragment,{children:[n.jsxs("style",{children:[ae,ne]}),n.jsx(N,{title:"Documentation",crumbs:[{label:"Documentation",to:"/docs"},{label:a.title}],sub:"How Sahra Command is built, secured and deployed, and what the demonstration simulates.",actions:n.jsxs(n.Fragment,{children:[n.jsx(D,{size:"sm",icon:"link",onClick:i,children:"Copy link"}),n.jsx(D,{size:"sm",icon:"download",onClick:()=>{const s=URL.createObjectURL(new Blob([a.md],{type:"text/markdown"})),l=document.createElement("a");l.href=s,l.download=a.file,l.click(),setTimeout(()=>URL.revokeObjectURL(s),1e3)},children:"Download .md"})]})}),n.jsx("div",{className:"doc-m",children:n.jsx("select",{className:"select",value:a.slug,onChange:s=>B(`/docs/${s.target.value}`),"aria-label":"Document",children:f.map(s=>n.jsx("option",{value:s.slug,children:s.title},s.slug))})}),n.jsxs("div",{className:"doc-wrap",children:[n.jsxs("nav",{className:"doc-nav","aria-label":"Documents",children:[n.jsx(q,{value:t,onChange:c,placeholder:"Search docs"}),n.jsx("div",{style:{height:10}}),t.trim().length>=2?n.jsxs(n.Fragment,{children:[n.jsx("div",{className:"gl",children:g.length?`${g.length} document${g.length===1?"":"s"}`:"No matches"}),g.map(s=>n.jsxs("a",{href:k(`/docs/${s.d.slug}`),className:"doc-hit",children:[n.jsxs("div",{className:"small strong",children:[s.d.title," ",n.jsx("span",{className:"faint xs",children:s.count})]}),s.snippet&&n.jsxs("div",{className:"xs faint",children:["…",h(s.snippet),"…"]})]},s.d.slug))]}):n.jsxs(n.Fragment,{children:[n.jsx("div",{className:"gl",children:"Documents"}),f.map(s=>n.jsxs("a",{href:k(`/docs/${s.slug}`),"aria-current":s.slug===a.slug?"page":void 0,children:[n.jsx("span",{children:s.title}),n.jsx("span",{className:"f",children:s.file})]},s.slug))]}),o&&!f.some(s=>s.slug===o)&&n.jsxs("div",{className:"xs faint",style:{padding:"10px"},children:["“",o,"” was not found, so the first document is shown."]})]}),n.jsxs("article",{className:"doc-body",children:[n.jsxs("div",{className:"row xs faint mb16",children:[n.jsx(C,{name:"file",size:13}),n.jsxs("span",{className:"mono",children:["docs/",a.file]}),n.jsxs("span",{className:"end",children:[Math.max(1,Math.round(a.words/220))," min read"]})]}),n.jsx("div",{className:"md",children:n.jsx(P,{blocks:a.blocks,ctx:m})}),n.jsx(ie,{slug:a.slug})]}),n.jsx("aside",{className:"doc-toc","aria-label":"On this page",children:r.length>0&&n.jsxs(n.Fragment,{children:[n.jsx("div",{className:"gl",children:"On this page"}),r.map(s=>n.jsx("a",{href:`#doc-${s.id}`,className:`${s.level===3?"l3":""}${d===s.id?" on":""}`,onClick:l=>{l.preventDefault(),p(s.id),O(s.id)},children:E(s.text)},s.id))]})})]})]})}function ie({slug:e}){const o=f.findIndex(c=>c.slug===e),a=f[o-1],t=f[o+1];return!a&&!t?null:n.jsxs("div",{className:"row mt24",style:{borderTop:"1px solid var(--line)",paddingTop:16},children:[a&&n.jsxs("a",{href:k(`/docs/${a.slug}`),className:"small",children:[n.jsx("span",{className:"faint xs",style:{display:"block"},children:"Previous"}),n.jsxs("span",{className:"row gap4",children:[n.jsx(C,{name:"chevronLeft",size:13}),a.title]})]}),t&&n.jsxs("a",{href:k(`/docs/${t.slug}`),className:"small end",style:{textAlign:"right"},children:[n.jsx("span",{className:"faint xs",style:{display:"block"},children:"Next"}),n.jsxs("span",{className:"row gap4",children:[t.title,n.jsx(C,{name:"chevron",size:13})]})]})]})}export{re as default};
