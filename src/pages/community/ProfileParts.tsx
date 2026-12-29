// Panels for the contact profile: relationships per division, consent, notes, communications, editing.
import { useState, type ReactNode } from 'react'
import type { Contact, DivisionId, LeadSource } from '@/data/types'
import { useDB } from '@/data/db'
import { contacts as contactsSvc, finance, programmes, applications as appsSvc, core } from '@/services'
import { byCurrency, fmtDate, fmtDateTime, fmtMoney, fmtRange, dateInTz, fullName, plural, relDay, dueLabel } from '@/lib/format'
import { Panel, A, Badge, Status, DivTag, Verified, Simulated, UserAvatar, When, Empty, Modal, Field, Btn, Switch, Callout, attempt, confirm, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { DIVISIONS, SOURCES, likelyDuplicates } from './helpers'

const ok = (fn: () => void) => attempt(() => { fn(); return true }) === true

function Row({ to, children, right }: { to?: string; children: ReactNode; right?: ReactNode }) {
  const inner = <><div className="grow" style={{ minWidth: 0 }}>{children}</div>{right && <div className="row gap4" style={{ flex: 'none' }}>{right}</div>}</>
  return to ? <A to={to} className="list-row">{inner}</A> : <div className="list-row">{inner}</div>
}
const Sub = ({ children }: { children: ReactNode }) => <div className="xs faint ellipsis">{children}</div>
const Head = ({ children }: { children: ReactNode }) => <div className="eyebrow" style={{ padding: '8px 14px 2px' }}>{children}</div>
const None = ({ children }: { children: ReactNode }) => <div className="small faint" style={{ padding: '8px 14px' }}>{children}</div>

export function RelationshipPanels({ contactId }: { contactId: string }) {
  const v = useDB(d => {
    const s = contactsSvc.contactSummary(contactId, d)
    return {
      s, exps: d.experiences, passTypes: d.passTypes, programmes: d.programmes, resources: d.resources, sessions: d.sessions,
      invoiceInfo: s.invoices.map(inv => ({ inv, status: finance.invoiceStatus(inv, d), balance: finance.invoiceBalance(inv, d), total: finance.invoiceTotals(inv).total })),
      tasks: d.tasks.filter(t => t.related?.type === 'contact' && t.related.id === contactId && t.status !== 'done'),
    }
  }, [contactId])
  const { s } = v
  const exp = (id?: string) => v.exps.find(e => e.id === id)
  const expAttendance = s.attendance.filter(a => a.experienceId)
  const checkins = s.attendance.filter(a => a.sessionId).sort((a, b) => b.at.localeCompare(a.at))
  const paid = s.payments.filter(p => p.status === 'succeeded' || p.status === 'partially-refunded')
  const totals = byCurrency(paid.map(p => p.amount))

  return <>
    <Panel tight title="Retreats and events" sub={`${plural(s.participations.length, 'retreat place')} · ${plural(s.registrations.length, 'event registration')} · ${plural(expAttendance.length, 'check-in')}`}>
      {s.participations.length + s.registrations.length === 0 ? <None>No retreats or events yet.</None> : <div className="divide">
        {s.participations.map(p => { const e = exp(p.experienceId); return <Row key={p.id} to={`/experiences/${p.experienceId}`} right={<Status value={p.status} />}>
          <div className="row gap8"><i style={{ width: 7, height: 7, borderRadius: 2, background: `var(--div-${e?.division ?? 'soul'})`, flex: 'none' }} /><span className="strong ellipsis">{e?.title ?? 'Experience'}</span></div>
          <Sub>{e ? <span className="row gap8">{fmtRange(e.startDate, e.endDate)}<Verified v={e.verification} compact /></span> : '—'}</Sub>
        </Row> })}
        {s.registrations.map(r => { const e = exp(r.experienceId); const came = expAttendance.some(a => a.experienceId === r.experienceId); return <Row key={r.id} to={`/experiences/${r.experienceId}`} right={came ? <Status value="attended" /> : <Status value={r.status === 'registered' ? 'confirmed' : r.status} label={r.status === 'registered' ? 'Registered' : undefined} />}>
          <div className="row gap8"><i style={{ width: 7, height: 7, borderRadius: 2, background: `var(--div-${e?.division ?? 'soul'})`, flex: 'none' }} /><span className="strong ellipsis">{e?.title ?? 'Event'}</span></div>
          <Sub>{e ? <span className="row gap8">{fmtRange(e.startDate, e.endDate)}<Verified v={e.verification} compact /></span> : '—'}</Sub>
        </Row> })}
      </div>}
    </Panel>

    <Panel tight title="Applications" sub={plural(s.applications.length, 'application')}>
      {!s.applications.length ? <None>No applications.</None> : <div className="divide">{[...s.applications].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).map(a => <Row key={a.id} to={`/applications/${a.id}`} right={<Status value={a.status} />}>
        <span className="strong ellipsis" style={{ display: 'block' }}>{exp(a.experienceId)?.title ?? appsSvc.KIND_LABEL[a.kind]}</span>
        <Sub><span className="row gap8"><span className="mono">{a.ref}</span><DivTag id={a.division} short /><span>Submitted <When iso={a.submittedAt} /></span></span></Sub>
      </Row>)}</div>}
    </Panel>

    <Panel tight title={<DivTag id="strength" />}>
      <Head>Coaching</Head>
      {s.coaching ? <Row to={`/strength/clients/${s.coaching.id}`} right={<Status value={s.coaching.stage} />}>
        <span className="strong">{v.programmes.find(p => p.id === s.coaching!.programmeId)?.name ?? 'Coaching'}</span>
        <Sub><span className="row gap4"><UserAvatar id={s.coaching.coachId} /> {core.userName(s.coaching.coachId)} · check-ins {s.coaching.checkInDay} · payment {s.coaching.paymentStatus}</span></Sub>
      </Row> : <None>Not a coaching client.</None>}
      <Head>Class passes</Head>
      {s.passes.length ? <div className="divide">{[...s.passes].sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt)).slice(0, 3).map(p => <Row key={p.id} to="/strength?tab=passes" right={<Status value={p.status} />}>
        <span className="strong">{v.passTypes.find(t => t.id === p.passTypeId)?.name ?? 'Pass'}</span>
        <Sub>{programmes.creditsLabel(p)}{p.expiresAt ? ` · until ${fmtDate(dateInTz(p.expiresAt))}` : ''}</Sub>
      </Row>)}</div> : <None>No class passes.</None>}
      <Head>Recent check-ins</Head>
      {checkins.length ? <div className="divide">{checkins.slice(0, 3).map(a => { const se = v.sessions.find(x => x.id === a.sessionId); return <Row key={a.id}><span className="small">{se?.title ?? 'Class'}</span><Sub>{fmtDateTime(a.at)} · {a.method === 'check-in' ? 'Checked in' : a.method}</Sub></Row> })}{checkins.length > 3 && <None>{plural(checkins.length - 3, 'earlier check-in')}</None>}</div> : <None>No class check-ins yet.</None>}
    </Panel>

    <Panel tight title={<DivTag id="strikers" />}>
      {s.football ? <Row to={`/football/players/${s.football.id}`} right={<Status value={s.football.status} />}>
        <span className="strong">{s.football.group}</span>
        <Sub>{s.football.membershipType === 'season' ? 'Season membership' : s.football.membershipType === 'drop-in' ? 'Drop-in' : 'Volunteer'}{s.football.position && s.football.position !== 'Not set' ? ` · ${s.football.position}` : ''}{s.football.renewalDue ? ` · renews ${relDay(s.football.renewalDue)}` : ''}</Sub>
      </Row> : <None>Not a Soul Strikers member. Football offerings are not yet confirmed by the founder.</None>}
    </Panel>

    <Panel tight title={<DivTag id="academy" />}>
      <Head>Orders</Head>
      {s.orders.length ? <div className="divide">{s.orders.map(o => <Row key={o.id} to="/academy?tab=orders" right={<><span className="small tnum">{fmtMoney(o.total)}</span><Status value={o.status} /></>}>
        <span className="strong mono">{o.number}</span><Sub>{o.items.map(i => v.resources.find(r => r.id === i.resourceId)?.title ?? 'Resource').join(', ')}</Sub>
      </Row>)}</div> : <None>No orders.</None>}
      <Head>Resource access</Head>
      {s.entitlements.length ? <div className="divide">{s.entitlements.map(e => <Row key={e.id} right={e.revokedAt ? <Badge tone="neutral">Revoked</Badge> : <Badge tone="ok">Active</Badge>}>
        <span className="small">{v.resources.find(r => r.id === e.resourceId)?.title ?? 'Resource'}</span><Sub>{e.source === 'order' ? 'From an order' : e.source === 'manual' ? 'Granted by staff' : 'Retreat bonus'} · {plural(e.downloads, 'download')}</Sub>
      </Row>)}</div> : <None>No digital resources.</None>}
    </Panel>

    <Panel tight title="Payments and invoices" sub={totals.length ? <>Paid {totals.map(m => fmtMoney(m)).join(' + ')} <span className="faint">(per currency, simulated)</span></> : 'No payments'} actions={<Simulated />}>
      {v.invoiceInfo.length > 0 && <><Head>Invoices</Head><div className="divide">{v.invoiceInfo.map(({ inv, status, balance, total }) => <Row key={inv.id} to={`/finance?tab=invoices&invoice=${inv.id}`} right={<Status value={status} />}>
        <span className="strong mono">{inv.number}</span><Sub>{fmtMoney({ amount: total, currency: inv.currency })}{balance > 0 ? ` · ${fmtMoney({ amount: balance, currency: inv.currency })} due ${fmtDate(inv.dueDate)}` : ' · settled'}</Sub>
      </Row>)}</div></>}
      <Head>Payments</Head>
      {s.payments.length ? <div className="divide">{[...s.payments].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6).map(p => <Row key={p.id} to={p.invoiceId ? `/finance?tab=invoices&invoice=${p.invoiceId}` : '/finance?tab=payments'} right={<><span className="small tnum strong">{fmtMoney(p.amount)}</span><Status value={p.status} /></>}>
        <span className="small ellipsis" style={{ display: 'block' }}>{p.description}</span><Sub><span className="row gap8"><DivTag id={p.division} short />{fmtDate(dateInTz(p.at), { year: true })} · {p.method.replace('-', ' ')}</span></Sub>
      </Row>)}{s.payments.length > 6 && <None>{plural(s.payments.length - 6, 'earlier payment')}</None>}</div> : <None>No payments recorded.</None>}
    </Panel>

    <Panel tight title="Inbox and tasks">
      <Head>Conversations</Head>
      {s.threads.length ? <div className="divide">{s.threads.map(t => <Row key={t.id} to={`/inbox?thread=${t.id}`} right={<Status value={t.status} />}><span className="small strong ellipsis" style={{ display: 'block' }}>{t.subject}</span><Sub>Updated <When iso={t.updatedAt} /></Sub></Row>)}</div> : <None>No inbox conversations.</None>}
      <Head>Open tasks</Head>
      {v.tasks.length ? <div className="divide">{v.tasks.map(t => <Row key={t.id} to={`/operations?task=${t.id}`} right={<Status value={t.status} />}><span className="small ellipsis" style={{ display: 'block' }}>{t.title}</span><Sub><span className="row gap4"><UserAvatar id={t.assigneeId} />{t.dueDate ? dueLabel(t.dueDate) : 'No due date'}</span></Sub></Row>)}</div> : <None>No open tasks.</None>}
    </Panel>
  </>
}

// ------------------------------------------------------------ Consent
export function ConsentPanel({ c }: { c: Contact }) {
  const change = async (key: 'marketingEmail' | 'whatsapp' | 'sms' | 'unsubscribed', value: boolean, label: string) => {
    const title = key === 'unsubscribed' ? (value ? 'Unsubscribe from all marketing?' : 'Remove the unsubscribe?') : `${value ? 'Turn on' : 'Turn off'} ${label.toLowerCase()}?`
    const yes = await confirm({ title, confirmLabel: 'Record change', body: <>Only record this when {c.firstName} asked for it, for example by email, on a form or in person. Consent reflects the member's own choice, never a team decision. The change is logged with your name and the time.{key === 'unsubscribed' && value ? ' Unsubscribing also turns off marketing email and the newsletter.' : ''}</> })
    if (yes && ok(() => contactsSvc.setConsent(c.id, { [key]: value }))) toast('Communication preferences updated')
  }
  const items: { key: 'marketingEmail' | 'whatsapp' | 'sms'; label: string; hint: string }[] = [
    { key: 'marketingEmail', label: 'Marketing email', hint: 'Newsletters and campaign emails' },
    { key: 'whatsapp', label: 'WhatsApp community', hint: 'Broadcasts in the WhatsApp community' },
    { key: 'sms', label: 'SMS', hint: 'Text reminders and updates' },
  ]
  const canWrite = useDB(() => core.can('contacts.write'))
  return <Panel title="Communication preferences" sub="Transactional messages (bookings, payments) don't need marketing consent">
    <div className="col gap12">
      {items.map(i => <div key={i.key} className="row between gap12">
        <div style={{ minWidth: 0 }}><div className="small strong">{i.label}</div><div className="xs faint">{i.hint}</div></div>
        <Switch checked={!c.consent.unsubscribed && c.consent[i.key]} disabled={!canWrite || (c.consent.unsubscribed && i.key === 'marketingEmail')} onChange={val => change(i.key, val, i.label)} label={undefined} />
      </div>)}
      <div className="row between gap12" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
        <div><div className="small strong">Unsubscribed from all marketing</div><div className="xs faint">{c.consent.unsubscribed ? 'Excluded from every marketing audience' : 'Can be included in consented segments'}</div></div>
        <Switch checked={c.consent.unsubscribed} disabled={!canWrite} onChange={val => change('unsubscribed', val, 'Unsubscribe')} />
      </div>
      <div className="row wrap gap8 xs muted"><Badge plain tone={c.newsletter ? 'olive' : 'neutral'}>Newsletter {c.newsletter ? 'subscribed' : 'not subscribed'}</Badge>{c.consent.unsubscribed && <Badge tone="bad">Unsubscribed</Badge>}</div>
      <div className="xs faint">Source: {c.consent.source} · updated {fmtDateTime(c.consent.updatedAt)}</div>
    </div>
  </Panel>
}

export function RestrictedRow() {
  return <section className="panel"><div className="list-row" style={{ alignItems: 'flex-start', padding: '12px 14px' }}>
    <Icon name="lock" size={16} style={{ color: 'var(--text-3)', marginTop: 2, flex: 'none' }} />
    <div className="grow">
      <div className="row wrap gap8"><span className="small strong">Restricted records</span><Badge plain>Production only</Badge></div>
      <div className="xs muted mt4">Travel documents, health information and emergency contacts are never collected or shown in Command. In production they live only in an approved secure workflow with restricted access and their own audit trail.</div>
    </div>
  </div></section>
}

// ------------------------------------------------------------ Notes
export function NotesPanel({ contactId }: { contactId: string }) {
  const notes = useDB(d => d.notes.filter(n => n.contactId === contactId).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at.localeCompare(a.at)), [contactId])
  const [body, setBody] = useState('')
  const add = () => { const t = body.trim(); if (!t) return; if (ok(() => contactsSvc.addNote(contactId, t))) { setBody(''); toast('Note added') } }
  return <Panel title="Notes" sub="Internal to the team. Never shared with the member.">
    <div className="col gap8">
      <textarea className="textarea" style={{ minHeight: 64 }} value={body} onChange={e => setBody(e.target.value)} placeholder="Add a note for the team" onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) add() }} aria-label="New note" />
      <div className="row"><span className="xs faint grow">Keep notes factual. Don't record health or other sensitive details here.</span><Btn size="sm" variant="primary" perm="contacts.write" disabled={!body.trim()} onClick={add}>Add note</Btn></div>
    </div>
    {notes.length > 0 ? <div className="divide mt12" style={{ margin: '12px -14px -14px' }}>{notes.map(n => <div key={n.id} className="list-row" style={{ alignItems: 'flex-start' }}>
      <UserAvatar id={n.authorId} />
      <div className="grow"><div className="row gap8 xs faint"><span className="strong" style={{ color: 'var(--text-2)' }}>{core.userName(n.authorId)}</span><When iso={n.at} />{n.pinned && <Badge tone="gold" plain><Icon name="pin" size={11} />Pinned</Badge>}</div><div className="small mt4" style={{ whiteSpace: 'pre-wrap' }}>{n.body}</div></div>
    </div>)}</div> : <div className="faint small mt12">No notes yet.</div>}
  </Panel>
}

// ------------------------------------------------------------ Communication history
const CH_ICON: Record<string, string> = { email: 'mail', whatsapp: 'phone', sms: 'phone', call: 'phone', instagram: 'instagram' }
const CH_LABEL: Record<string, string> = { email: 'Email', whatsapp: 'WhatsApp (logged)', sms: 'SMS', call: 'Call (logged)', instagram: 'Instagram (logged)' }
export function CommunicationHistory({ contactId }: { contactId: string }) {
  const list = useDB(d => d.communications.filter(c => c.contactId === contactId).sort((a, b) => b.at.localeCompare(a.at)), [contactId])
  const [all, setAll] = useState(false)
  const shown = all ? list : list.slice(0, 6)
  return <Panel tight title="Communication history" sub="Prepared, logged and received messages. Nothing here was sent for real.">
    {!list.length ? <Empty icon="mail" title="No messages yet" /> : <div className="divide">{shown.map(m => <div key={m.id} className="list-row" style={{ alignItems: 'flex-start' }}>
      <Icon name={CH_ICON[m.channel] ?? 'mail'} size={15} style={{ color: 'var(--text-3)', marginTop: 3, flex: 'none' }} />
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="row wrap gap8"><span className="small strong ellipsis">{m.subject}</span><Status value={m.status} label={m.status === 'draft' ? 'Draft · not sent' : undefined} />{m.category === 'marketing' && <Badge tone="rust" plain>Marketing</Badge>}</div>
        <div className="xs muted ellipsis">{m.body}</div>
        <div className="xs faint">{m.direction === 'inbound' ? 'Received' : 'Outbound'} · {CH_LABEL[m.channel] ?? m.channel} · <When iso={m.at} />{m.by ? ` · ${core.userName(m.by)}` : ''}</div>
      </div>
    </div>)}{list.length > 6 && <div className="list-row"><Btn size="xs" variant="ghost" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</Btn></div>}</div>}
  </Panel>
}

// ------------------------------------------------------------ Edit profile
export function EditProfileModal({ c, onClose }: { c: Contact; onClose: () => void }) {
  const [f, setF] = useState({ firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone ?? '', city: c.city, region: c.region, divisions: [...c.divisions], source: c.source, communityMember: c.communityMember, newsletter: c.newsletter })
  const [touched, setTouched] = useState(false)
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p })
  const errs = { firstName: !f.firstName.trim() ? 'Required' : '', email: !/.+@.+\..+/.test(f.email) ? 'Enter a valid email' : '' }
  const dups = useDB(d => likelyDuplicates({ id: c.id, firstName: f.firstName, lastName: f.lastName, email: f.email, phone: f.phone || undefined, duplicateOf: undefined }, d), [f.firstName, f.lastName, f.email, f.phone])
  const save = () => {
    setTouched(true); if (errs.firstName || errs.email) return
    if (ok(() => contactsSvc.updateContact(c.id, { ...f, firstName: f.firstName.trim(), lastName: f.lastName.trim(), email: f.email.trim().toLowerCase(), phone: f.phone.trim() || undefined }))) { toast('Profile updated'); onClose() }
  }
  return <Modal open onClose={onClose} title={`Edit ${fullName(c)}`} sub="Fictional demonstration record" footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="contacts.write" onClick={save}>Save changes</Btn></>}>
    <div className="form-grid">
      <Field label="First name" error={touched ? errs.firstName : ''}><input className="input" value={f.firstName} onChange={e => set({ firstName: e.target.value })} data-autofocus /></Field>
      <Field label="Last name"><input className="input" value={f.lastName} onChange={e => set({ lastName: e.target.value })} /></Field>
      <Field label="Email" error={touched ? errs.email : ''}><input className="input" type="email" value={f.email} onChange={e => set({ email: e.target.value })} /></Field>
      <Field label="Phone"><input className="input" value={f.phone} onChange={e => set({ phone: e.target.value })} /></Field>
      <Field label="City"><input className="input" value={f.city} onChange={e => set({ city: e.target.value })} /></Field>
      <Field label="State / region"><input className="input" value={f.region} onChange={e => set({ region: e.target.value })} /></Field>
      <Field label="Division interests" className="full"><div className="row wrap">{DIVISIONS.map(dv => <button key={dv.id} className="chip" aria-pressed={f.divisions.includes(dv.id)} onClick={() => set({ divisions: f.divisions.includes(dv.id) ? f.divisions.filter(x => x !== dv.id) : [...f.divisions, dv.id as DivisionId] })}>{dv.name}</button>)}</div></Field>
      <Field label="Source"><select className="select" value={f.source} onChange={e => set({ source: e.target.value as LeadSource })}>{SOURCES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
      <div className="col gap8" style={{ justifyContent: 'flex-end' }}>
        <Switch checked={f.communityMember} onChange={v => set({ communityMember: v })} label="Community member" />
        <Switch checked={f.newsletter} onChange={v => set({ newsletter: v })} label="Newsletter subscriber" />
      </div>
    </div>
    <p className="xs faint mt12">Marketing, WhatsApp and SMS consent are changed in Communication preferences, only at the member's request.</p>
    {dups.length > 0 && <div className="mt12"><Callout tone="warn">These details match {dups.map(x => `${fullName(x)} (${x.email})`).join(', ')}. You can merge the records from Possible duplicates.</Callout></div>}
  </Modal>
}
