# Sahra Command: builder brief (read this first)

Sahra Command is a demonstration admin platform for **Sahra & Soul**, a faith-centred women's retreats,
strength, football and education collective founded by Ameena Pirzada (Northern Virginia / DMV). SteepSites
is building it to present to the founder. It must feel like a premium, calm, custom-built enterprise product
(think Linear / Stripe / Notion quality, but an original identity). Everything is fictional demo data.

## Stack and layout
- React 19 + TypeScript (strict), Vite. No other runtime dependencies. Do NOT install packages.
- Hash routing: `src/lib/router.ts` (`navigate(to)`, `useRoute()`, `setQuery(patch)`, `href(to)`). Routes live in
  `src/shell/routes.tsx` (already wired; do not edit). Every page is `export default function X({ params, query }: PageProps)`.
- Data: `src/data/types.ts` (read it fully), seed in `src/data/seed.ts` (skim it for story records), store in `src/data/db.ts`.
  Read with `useDB(d => ..., [deps])` (recomputes when the store changes or deps change). **Never mutate the store from a page.**
  All writes go through `src/services/*` (barrel `src/services/index.ts`: `core, automations, contacts, applications,
  experiences, programmes, finance, workspace, analytics`). Read the services you need before writing UI.
- UI kit: `src/ui/kit.tsx` (Btn, A, Badge, Status, DivTag, DivDot, Verified, Simulated, Avatar, UserAvatar, UserSelect,
  Modal, Drawer, confirm(), toast(), attempt(), Menu, MoreMenu, Tabs, Seg, Switch, Field, SearchInput, PageHeader,
  Stat, Panel, Empty, Skeleton, Callout, Capacity, Progress, When, KV, Timeline, DataTable, Kanban, DateRange,
  useLocalState). Charts: `src/ui/charts.tsx` (BarChart, LineChart, Legend, HBars, Funnel, Spark, DIV_COLORS).
  Records: `src/ui/records.tsx` (ContactLink, ExperienceLink, EmailPreview). Icons: `src/ui/icons.tsx` (`<Icon name="..."/>`; see the key list).
- Styles: `src/styles/app.css` holds the whole design system. Use its classes (`panel`, `panel-h`, `panel-b`, `stats`,
  `list-row`, `divide`, `grid g2/g3/g4/g-main`, `row`, `col`, `gap*`, `mt*`, `muted`, `faint`, `small`, `xs`, `strong`,
  `tnum`, `chip`, `filters`, `callout`, `kv-grid`, `tl`, `board`, `cal*`, `week`, `form-grid`, `checklist`, `thumb t-soul` ...).
  Prefer inline `style` only for one-off layout. Do not add global CSS files; if you truly need a class, put a small
  `<style>` string in your own component file scoped with a unique class prefix.
- Division scope: `useScope()` from `src/shell/division.tsx` returns `{ scope }` = `'all' | DivisionId`. Pages that list
  multi-division data should respect it (use `inScope(scope, x.division)`).
- Permissions: `core.can('perm')`. Buttons take `perm="..."` to disable themselves for roles that can't act. Service
  calls throw `PermissionError`; wrap writes in `attempt(() => service.call(), 'Success message')` which toasts errors.

## Product rules (non-negotiable)
- Demo data is fictional. Never imply anything is sent, charged, published to the live website or connected for real.
  Use wording like "Preview · not sent", "Simulated payment", "Publishing to sahraandsoul.com needs the approved integration".
- Public facts verified on sahraandsoul.com (Dec 29, 2026) carry `verification` on experiences and `verified` on
  sessions/locations. Show the `<Verified v={exp.verification}/>` marker where dates/details appear. Unverified =
  "Demo". Soul Strikers FC and Sahra Academy offerings are **unconfirmed**: label them so (DivTag already adds this).
- Money: integer minor units with a currency. Format with `fmtMoney`. Never add different currencies together;
  show per-currency (`byCurrency`) or converted with a visible "at demo rates" note (`sumConverted`).
- Dates: `src/lib/format.ts` (fmtDate, fmtRange, fmtDateTime(iso, tz), dateInTz, today(), relDay, addDays...). Org time
  zone America/New_York. Retreats show their local time zone (Asia/Dhaka, Asia/Riyadh) where times matter.
- Health, passport, ID and emergency-contact data are never collected or shown. Where a real system would need
  them, show a locked "Restricted secure workflow (production only)" placeholder.
- Every button must work or clearly say what integration/permission it needs. Destructive actions use `confirm()`
  and offer undo where feasible (toast with action).
- Decisions (accept/decline applications) are always made by a person; nothing auto-decides.

## Design and copy
- Calm, dense, professional. Tables for operational data. Panels used selectively. No giant welcome banners, no
  decorative gradients, no meaningless metrics, no oversized headings (page title is 19px via PageHeader).
- Sans-serif UI (Inter Tight). The brand serif (`brand-type` class / Marcellus) only for small brand moments.
- US English. Sentence case. Short, plain labels. No emoji. No em dashes in UI copy.
- Mobile matters: tables collapse via `DataTable mobileCard`, use `g2/g3` grids that stack, touch targets ≥ 36px on
  mobile-first screens (check-in). Test mentally at 390px wide.
- Loading: pages render synchronously from the store; use Empty states for empty data.
- Each page uses `PageHeader` with breadcrumbs (`crumbs`), a short `sub`, and contextual `actions`.
- Add `trackRecent(type, id, label, href)` (from `core`) in a `useEffect` on record detail pages so "Recently viewed" works.

## Working rules
- Only create or edit files inside the folders you were assigned. Do not edit shared files (types, seed, db,
  services, kit, charts, records, icons, app.css, shell, routes). If you need a shared helper, write it inside your
  own folder. If a shared service has a bug or missing function that you truly need, implement the logic in your own
  folder (calling existing services) or describe the change in your final report.
- Typecheck with `cd /home/claude/sahra-command && timeout 170 npx tsc --noEmit` (must pass with zero errors in your files;
  other agents are working in parallel, so ignore errors that are only in files you don't own). Do not run `vite build`
  or start dev servers. There is no browser available.
- Do not call any `mcp__hearthbot__` tools. Do not touch git. Do not use the network.
- Finish with a short report: files written, what works, anything you could not do, and any shared change you need.
