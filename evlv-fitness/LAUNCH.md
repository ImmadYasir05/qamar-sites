# EVLV Fitness: launch checklist

Preview build at https://qamar-sites.netlify.app/evlv-fitness/ . Static, multi page site (HTML, CSS, vanilla JS) with every editable value in `assets/content.js`.
`mode: 'preview'` shows dashed placeholders and DEV notes. Set `mode: 'production'` at launch and they disappear (empty fields fall back to neutral wording or hide their section).

## Content still needed from Amina
- Photography and video: every image slot is a labelled placeholder (hero coaching footage, portrait, sessions, classes, community, member nights). No AI images of Amina are used.
- Biography, coaching philosophy, personal message (`coach.*`).
- Verified qualifications with issuing bodies, and training specialities.
- Training location: gym name, suburb and state, service area (Instagram lists @afpunchbowlwest; confirm).
- Package structure, session counts and AUD prices (`packages`), online coaching inclusions (`onlineInclusions`, set `confirmed: true`).
- Group class timetable, categories, capacity (`classes`, `classCategories`).
- 8 Week Challenge dates, price, places, weekly structure, requirements, inclusions (`challenge`).
- Genuine, client approved results and testimonials with written consent (`results`, `testimonials`, `consent: true`).
- Cancellation, rescheduling, payment and refund terms (terms page fields).
- Review of the privacy policy, terms, accessibility statement and journal article.

## Integrations and credentials needed
| Feature | Now | Needed for production |
| --- | --- | --- |
| Coaching application, contact, challenge interest | Netlify Forms (real submissions, spam honeypot) on the Qamar Sites Netlify account | Move to EVLV's own Netlify site or the database; set email notifications to Amina; add reCAPTCHA or Turnstile if spam appears |
| Consultation booking | Empty state, no fake slots | Cal.com, Calendly or Acuity account; paste link into `bookingUrl`; connect Google Calendar |
| Client portal | Front end with demo data in the browser only; sign in disabled | Supabase (or similar) project: Auth, Postgres with row level security per client, private storage bucket for progress photos, server side email (Resend or Postmark) |
| Coach dashboard | Front end with demo data; sign in disabled | Same backend with a coach role; Netlify Forms or webhooks feeding leads |
| Payments | Not connected | Stripe account in AUD (packages, challenge, class passes), webhooks to the database |
| Class booking and capacity | Register interest only | Booking backend or scheduling provider per class |
| Website content editing | `assets/content.js` | Database backed CMS through the coach dashboard |
| Analytics | None | Plausible or Google Analytics 4 with a consent banner |
| Domain | qamar-sites.netlify.app/evlv-fitness/ | Custom domain; update `siteUrl`, canonical URLs, sitemap; move `robots.txt` to the root; remove `noindex` meta tags |

## Before go live
- Set `mode: 'production'`, remove the `noindex` robots meta from every page (portal and admin keep theirs).
- Automated (axe, Lighthouse) and manual accessibility testing with VoiceOver and keyboard only. Do not claim compliance from automated results alone.
- Test in Instagram's in app browser on iPhone and Android.
- Rebuild pages from `_source/build.py` after copy changes, or edit the HTML directly.
