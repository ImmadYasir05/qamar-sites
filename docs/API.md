# API contracts: Sahra & Soul 2.0 ↔ Sahra Command

The public website and Command share one data model but two very different surfaces:

- **Public API** (`/public/v1`): unauthenticated or member-authenticated, read-mostly, returns only published, public fields.
- **Admin API** (`/admin/v1`): staff only, authenticated, every call authorised on the server by role and division.

Nothing below is live. In the demonstration the same logic runs locally (`workspace.publicApi` and `applications.submitPublicForm`), and the Website module shows the JSON the listing endpoint would return.

## Public endpoints

### GET /public/v1/experiences

Published retreats and events for listings and calendars.

```json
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
```

`placesLeft` is only included when five or fewer places remain. Never included: participants, applications, internal notes, budgets, contact details, payment data.

### GET /public/v1/experiences/:slug

The listing fields plus `body` and, if the itinerary is published, `itinerary: [{ title, date, blocks: [{ start, end, title, location, note }] }]`. `note` is the participant-facing note only; internal notes never leave Command.

### GET /public/v1/classes?from=&to=

Upcoming Fajr Move Club classes: `[{ start, location, verified }]`.

### GET /public/v1/pass-types

`[{ id, name, price, credits, validity, description }]`.

### POST /public/v1/partials

Saves progress on a multi-step form so a half-finished application is not lost and staff can see it.

```json
{ "formKey": "retreat-application", "partialId": "psub_…", "step": 2, "email": "name@example.com", "answers": { "experience": "uplift-our-ummah-bangladesh" } }
```

Response: `{ "partialId": "psub_…" }`. Partials expire after the retention period in Settings (30 days by default).

### POST /public/v1/applications

```json
{
  "formKey": "retreat-application",
  "experienceSlug": "uplift-our-ummah-bangladesh",
  "partialId": "psub_…",
  "person": { "firstName": "Amira", "lastName": "Hassan", "email": "amira.hassan@example.com", "city": "Annandale", "region": "VA", "newsletter": true },
  "answers": [{ "q": "Why does this experience call to you?", "a": "…" }],
  "captchaToken": "…"
}
```

Server behaviour: validate, rate limit, match or create the contact by email, create the application with status `new`, convert the partial, emit `application.submitted` (automations prepare the confirmation email and review task). Response: `{ "reference": "APP-1062" }`. Never returns other people's data.

### POST /public/v1/registrations

Event registration: `{ experienceSlug, person }` → `{ status: "registered" | "waitlisted" }`. Paid events return a Stripe Checkout session URL instead; the registration is confirmed only by the verified webhook.

### POST /public/v1/passes/checkout

`{ passTypeId, person }` → Stripe Checkout URL. The pass becomes `active` only when the `checkout.session.completed` webhook is verified on the server.

### POST /public/v1/newsletter

`{ email, firstName?, consent: { marketingEmail: true, source: "website footer" } }`. Double opt-in recommended.

### Member portal (authenticated member)

- `GET /public/v1/me/experiences`: the member's own participations, checklist items marked participant-facing, published itineraries.
- `GET /public/v1/me/passes`: own passes and remaining credits.
- `GET /public/v1/me/resources`: Academy entitlements and signed, short-lived download links.

## Admin endpoints (examples)

All require a staff session, enforce role permissions and division scope on the server, and write an audit log entry.

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| GET | /admin/v1/contacts?q=&division=&tag= | contacts.read | Paginated; restricted fields excluded |
| POST | /admin/v1/contacts | contacts.write | Duplicate check by email |
| POST | /admin/v1/contacts/:id/merge | contacts.write | Moves all linked records |
| PATCH | /admin/v1/applications/:id/status | applications.write, applications.decide for accept/decline/waitlist | Body `{ to, note }`; capacity checked in a transaction |
| POST | /admin/v1/sessions/:id/check-ins | classes.checkin | Unique (session, contact); credit deduction in the same transaction |
| DELETE | /admin/v1/check-ins/:id | classes.checkin | Returns the credit |
| POST | /admin/v1/invoices | finance.write | Totals computed on the server |
| GET | /admin/v1/reports/revenue?from=&to=&division= | finance.read | Per currency plus reporting-currency conversion |
| PATCH | /admin/v1/content/:id | marketing.write | Creates a revision |
| POST | /admin/v1/content/:id/publish | website.publish | Triggers the website rebuild/revalidation webhook |
| POST | /admin/v1/automations/:id/test | automations.manage | Dry run, no side effects |

## Webhooks into Command

- `POST /webhooks/stripe`: signature verified with the Stripe signing secret; idempotent on event id; the only way a payment becomes `succeeded`.
- `POST /webhooks/jotform` and Google Forms (via Apps Script): shared-secret verified; mapped to `POST /public/v1/applications` semantics so existing forms can keep running during a transition.

## Webhooks out of Command

- `content.published` → the public site revalidates the affected pages.
- `experience.availability_changed` → the site updates "places left" and waitlist labels.
