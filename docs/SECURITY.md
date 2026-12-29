# Security, privacy and production requirements

## Safeguards implemented in the demonstration

- Only fictional people and records. Emails use example.com addresses; phone numbers use the 555 range.
- No passport, ID, medical, health or emergency-contact data is collected or shown anywhere, including the public forms. Places where a real system would need them show a locked "restricted secure workflow" note.
- Permission checks in the service layer for every write (for example `applications.decide` for acceptances, `finance.write` for simulated payments, `website.publish` for publishing), with the UI disabling what a role cannot do. Role preview shows the effect.
- Decisions are never automated. Automations can only create internal tasks, notifications and previews; idempotency keys prevent duplicate runs.
- Attendance is unique per person per class, so credits cannot be deducted twice.
- Different currencies are never added together.
- Consent is stored per contact with source and date; marketing audiences exclude people without consent or who unsubscribed.
- Every important action writes an audit log entry.
- No secret keys exist in the client code. Integrations show honest states and never "Connected".
- The demo pages are marked `noindex`.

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
