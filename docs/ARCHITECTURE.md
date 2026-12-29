# Architecture

## Overview

Sahra Command is a single-page React 19 + TypeScript application built with Vite. It has no runtime dependencies beyond React. The demonstration runs entirely in the browser against a fictional dataset kept in `localStorage`.

```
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
```

## Data model

`src/data/types.ts` defines the entities: organisations and divisions, users, roles and permissions, contacts, consent, notes, experiences (retreats, events, Academy experiences), itineraries and activity blocks, applications and partial submissions, participants, rooms, transport, sessions, registrations, attendance, pass types, class passes and pass usage, programmes and coaching clients, football members and equipment, resources, orders and entitlements, invoices, payments, refunds, expenses and discounts, segments, campaigns, email templates and email campaigns, communications, social posts, documents, tasks and projects, automations and automation runs, website content with revisions, inbox threads, notifications, audit logs and activity.

Records reference each other by id. Nothing is copied between modules: a contact's journey, a retreat's participants and the dashboard all read the same records.

Money is always an integer in minor units with a currency. Amounts in different currencies are never added together; reports either list per currency or convert with the explicit demo rate table in Settings.

Times are stored as UTC ISO strings. The organisation time zone is America/New_York; retreats carry their own time zone (Asia/Dhaka, Asia/Riyadh) for itineraries and transport.

## Service layer

Pages never write to the store. They call services in `src/services`:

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

- **Accepting an application** creates or reactivates the participant, updates capacity, adds the division to the contact, creates a welcome task, logs activity and audit, and emits `application.accepted` for automations.
- **Checking in** records attendance once per person per class, deducts one credit from the best valid pass, writes pass usage, updates the contact's activity and refuses a second check-in. Undo reverses all of it.
- **Recording a simulated payment** updates the invoice balance and instalment schedule, ticks the participant's deposit or balance checklist item and confirms a pending participant.
- **Editing website content** linked to an experience updates the experience, so listings, detail pages and the calendar stay consistent.

## Store

`src/data/db.ts` keeps one in-memory object, persisted to `localStorage` under `sahra-command:demo-db`. `useDB(selector, deps)` re-renders components when the store changes. **Reset demonstration data** reseeds it. This store is not a backend and must not be used for real data.

## Routing

Hash routing (`#/community/con_layla`) so the static build works from any folder without server rewrites. Filters and tabs live in the URL query so views can be shared and the guided demo can deep-link.

## Design system

`src/styles/app.css` derives a calm operational palette from the public site (night, paper, sand, olive, rust and gold): warm off-white surfaces, stone neutrals, espresso text, olive and terracotta accents, one restrained colour per division and separate status colours. Inter Tight is used for the interface; Marcellus appears only in the wordmark, emails and the public preview. Light and dark modes, reduced-motion support and print styles for invoices are included.
