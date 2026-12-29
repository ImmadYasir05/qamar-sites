import { useState } from 'react'
import type { Communication, Experience } from '@/data/types'
import { useDB } from '@/data/db'
import { finance } from '@/services'
import { Btn, Badge, Status, Seg, Panel, Field, Empty, When, Callout } from '@/ui/kit'
import { EmailPreview } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { fmtDate, fmtMoney, fullName, relDay } from '@/lib/format'
import { clock, tzAbbr } from '../shared'

const CH_ICON: Record<Communication['channel'], string> = { email: 'mail', whatsapp: 'phone', sms: 'phone', call: 'phone', instagram: 'instagram' }
const TEMPLATES: { key: string; label: string; forEvent?: boolean; forRetreat?: boolean }[] = [
  { key: 'app_accepted', label: 'Accepted', forRetreat: true },
  { key: 'retreat_prep', label: 'Preparation', forRetreat: true },
  { key: 'payment_reminder', label: 'Payment reminder', forRetreat: true },
  { key: 'event_reminder', label: 'Event reminder', forEvent: true, forRetreat: true },
]

export function CommunicationsTab({ e }: { e: Experience }) {
  const isEvent = e.type === 'event'
  const tpls = TEMPLATES.filter(t => isEvent ? t.forEvent : t.forRetreat)
  const [key, setKey] = useState(tpls[0].key)
  const data = useDB(d => {
    const people = isEvent
      ? d.registrations.filter(r => r.experienceId === e.id && r.status !== 'cancelled').map(r => r.contactId)
      : d.participants.filter(p => p.experienceId === e.id && p.status !== 'cancelled').map(p => p.contactId)
    const apps = d.applications.filter(a => a.experienceId === e.id)
    const appIds = new Set(apps.map(a => a.id))
    const ids = new Set([...people, ...apps.map(a => a.contactId)])
    const comms = d.communications.filter(c => (c.related?.type === 'experience' && c.related.id === e.id) || (c.related?.type === 'application' && appIds.has(c.related.id))
      || (ids.has(c.contactId) && (c.subject.includes(e.title) || (c.templateKey === 'app_received' && apps.some(a => a.contactId === c.contactId && Math.abs(new Date(a.submittedAt).getTime() - new Date(c.at).getTime()) < 86400000)))))
      .sort((a, b) => b.at.localeCompare(a.at))
    const contacts = [...new Set(people)].map(id => d.contacts.find(c => c.id === id)!).filter(Boolean).sort((a, b) => fullName(a).localeCompare(fullName(b)))
    const tmpl = Object.fromEntries(d.emailTemplates.map(t => [t.key, t]))
    const loc = d.locations.find(l => l.id === e.locationId)
    return { comms, contacts, tmpl, loc, invs: d.invoices.filter(i => i.experienceId === e.id), contactOf: Object.fromEntries(d.contacts.filter(c => ids.has(c.id)).map(c => [c.id, c])) }
  }, [e.id])
  const [cid, setCid] = useState(data.contacts[0]?.id ?? '')
  const contact = data.contacts.find(c => c.id === cid) ?? data.contacts[0]
  const t = data.tmpl[key]
  const extra = useDB(d => {
    const inv = data.invs.find(i => i.contactId === contact?.id)
    const next = inv ? finance.scheduleState(inv, d).find(s => !s.paid) : undefined
    return {
      amount_due: inv && next ? fmtMoney({ amount: next.amount - next.covered, currency: inv.currency }) : inv ? fmtMoney({ amount: Math.max(0, finance.invoiceBalance(inv, d)), currency: inv.currency }) : '{{amount_due}}',
      due_date: next ? fmtDate(next.due, { year: true }) : '{{due_date}}',
      event_day: relDay(e.startDate) === 'Tomorrow' ? 'tomorrow' : fmtDate(e.startDate, { weekday: true }),
      event_time: e.startTime ? `${clock(e.startTime)} ${tzAbbr(e.timezone, e.startDate)}` : 'the start time in your itinerary',
      event_location: data.loc?.name ?? e.destination,
    }
  }, [contact?.id, e.id])

  return <div className="grid g-main-l" style={{ alignItems: 'start' }}>
    <div className="col gap12">
      <div className="row wrap gap8">
        <Seg value={key} onChange={setKey} options={tpls.map(x => ({ id: x.key, label: x.label }))} />
        <span className="grow" />
        <Badge tone="gold">Preview · not sent</Badge>
      </div>
      <div className="row wrap gap8">
        <Field label="Personalise for" className="grow"><select className="select" value={contact?.id ?? ''} onChange={ev => setCid(ev.target.value)} disabled={!data.contacts.length}>{data.contacts.length ? data.contacts.map(c => <option key={c.id} value={c.id}>{fullName(c)}</option>) : <option>No {isEvent ? 'registrations' : 'participants'} yet</option>}</select></Field>
      </div>
      {t ? <EmailPreview subject={t.subject} preview={t.preview} blocks={t.blocks} contact={contact} experience={e} category={t.category} extra={extra} /> : <Empty title="Template not found" />}
      <div className="row gap8 wrap">
        <Btn icon="send" disabled title="Sending needs the approved email integration">Send</Btn>
        <span className="xs faint">Sending needs the approved email integration. Previews never leave Sahra Command.</span>
      </div>
    </div>
    <Panel title="Logged communications" sub={`With ${isEvent ? 'registrants' : 'participants and applicants'} of this ${isEvent ? 'event' : 'retreat'}`} tight>
      {data.comms.length ? <div className="divide">{data.comms.slice(0, 20).map(c => <div key={c.id} className="list-row" style={{ alignItems: 'flex-start' }}>
        <Icon name={CH_ICON[c.channel]} style={{ color: 'var(--text-3)', marginTop: 3, flex: 'none' }} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="small strong ellipsis">{c.subject}</div>
          <div className="xs faint ellipsis">{fullName(data.contactOf[c.contactId])} · {c.direction === 'inbound' ? 'Received' : 'Outbound'} · {c.channel}</div>
        </div>
        <div className="col gap4" style={{ alignItems: 'flex-end', flex: 'none' }}><Status value={c.status} /><span className="xs faint"><When iso={c.at} /></span></div>
      </div>)}</div> : <div className="panel-b small faint">Nothing logged yet. Accepting an application prepares an acceptance email preview here.</div>}
      <div className="panel-f"><Callout>Emails in the demo are prepared as previews. WhatsApp and calls are logged manually, never sent from here.</Callout></div>
    </Panel>
  </div>
}
