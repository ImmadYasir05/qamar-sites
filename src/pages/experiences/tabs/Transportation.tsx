import { useState } from 'react'
import type { Experience, Transport } from '@/data/types'
import { useDB } from '@/data/db'
import { experiences, core } from '@/services'
import { Btn, Modal, Field, Panel, Empty, Capacity, Badge, attempt } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { NewTask } from '@/shell/QuickCreate'
import { setQuery } from '@/lib/router'
import { addDays, dateInTz, fullName, zonedToISO, ORG_TZ, cx } from '@/lib/format'
import { instant, tzLabel, isIntl, projectFor } from '../shared'

const MODES: { id: Transport['mode']; label: string; icon: string }[] = [{ id: 'flight', label: 'Flight', icon: 'plane' }, { id: 'coach', label: 'Coach', icon: 'bus' }, { id: 'van', label: 'Van', icon: 'bus' }, { id: 'train', label: 'Train', icon: 'bus' }, { id: 'boat', label: 'Boat', icon: 'compass' }]
const modeOf = (m: Transport['mode']) => MODES.find(x => x.id === m) ?? MODES[0]

export function TransportationTab({ e }: { e: Experience }) {
  const [adding, setAdding] = useState(false)
  const [manage, setManage] = useState<string | null>(null)
  const [reminder, setReminder] = useState<Transport | null>(null)
  const data = useDB(d => ({
    list: d.transports.filter(t => t.experienceId === e.id).sort((a, b) => a.departAt.localeCompare(b.departAt)),
    pars: d.participants.filter(p => p.experienceId === e.id && p.status !== 'cancelled').map(p => ({ p, c: d.contacts.find(c => c.id === p.contactId) })).sort((a, b) => fullName(a.c).localeCompare(fullName(b.c))),
    tasks: d.tasks.filter(t => t.related?.type === 'experience' && t.related.id === e.id),
    canWrite: core.can('experiences.write', d),
  }), [e.id])
  const intl = isIntl(e)

  return <div className="col gap16">
    <div className="row wrap gap8">
      <span className="small muted">Times are shown in {tzLabel(e.timezone, e.startDate)}{intl && ', with Northern Virginia time alongside'}. Bookings here are fictional; tickets are never purchased from Sahra Command.</span>
      <span className="grow" />
      <Btn size="sm" icon="plus" perm="experiences.write" onClick={() => setAdding(true)}>Add transport</Btn>
    </div>
    {!data.list.length && <div className="panel"><Empty icon="plane" title="No group transport yet" body="Add flights, coaches or trains and assign participants to seats." action={<Btn variant="primary" icon="plus" perm="experiences.write" onClick={() => setAdding(true)}>Add transport</Btn>} /></div>}
    {data.list.map(t => {
      const m = modeOf(t.mode)
      const assigned = data.pars.filter(x => t.participantIds.includes(x.p.id))
      const notOn = data.pars.filter(x => !t.participantIds.includes(x.p.id))
      const reminderTask = data.tasks.find(x => x.id === t.reminderTaskId) ?? data.tasks.find(x => x.title.includes(t.label))
      const open = manage === t.id
      return <Panel key={t.id} title={<span className="row gap8"><span style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--info-soft)', color: 'var(--info)', display: 'grid', placeItems: 'center' }}><Icon name={m.icon} /></span>{t.label}</span>} sub={`${m.label} · ${t.provider}`}
        actions={<div className="row gap4">{reminderTask ? <Btn size="sm" variant="ghost" icon="checks" title={reminderTask.title} onClick={() => setQuery({ tab: 'tasks' })}>Reminder task{reminderTask.status === 'done' ? ' · done' : ''}</Btn> : <Btn size="sm" variant="ghost" icon="bell" perm="tasks.write" onClick={() => setReminder(t)}>Reminder task</Btn>}</div>}>
        <div className="grid g3">
          <div><div className="xp-section">Depart</div><div className="strong">{t.from}</div><div className="small tnum">{instant(t.departAt, e.timezone)}</div>{intl && <div className="xs faint tnum">{instant(t.departAt, ORG_TZ)}</div>}</div>
          <div><div className="xp-section">Arrive</div><div className="strong">{t.to}</div><div className="small tnum">{instant(t.arriveAt, e.timezone)}</div>{intl && <div className="xs faint tnum">{instant(t.arriveAt, ORG_TZ)}</div>}</div>
          <div><div className="xp-section">Seats</div><Capacity taken={t.participantIds.length} capacity={t.seats} />{notOn.length > 0 && <div className="xs faint mt4">{notOn.length} participant{notOn.length === 1 ? ' is' : 's are'} not on this {m.label.toLowerCase()}</div>}</div>
        </div>
        {t.notes && <div className="small muted mt12"><Icon name="info" size={13} style={{ verticalAlign: -2 }} /> {t.notes}</div>}
        <div className="row gap8 mt12 wrap">
          <div className="avatars">{assigned.slice(0, 10).map(x => <span key={x.p.id} className="avatar" title={fullName(x.c)}>{(x.c?.firstName[0] ?? '') + (x.c?.lastName[0] ?? '')}</span>)}</div>
          {assigned.length > 10 && <span className="xs faint">+{assigned.length - 10}</span>}
          <span className="grow" />
          <Btn size="sm" variant={open ? 'default' : 'ghost'} icon={open ? 'chevronUp' : 'people'} onClick={() => setManage(open ? null : t.id)}>{open ? 'Done' : 'Manage passengers'}</Btn>
        </div>
        {open && <div className="mt12" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          <div className="xs faint mb8">Tap to add or remove. Seats left: {Math.max(0, t.seats - t.participantIds.length)}.</div>
          <div className="xp-chips">{data.pars.map(x => { const on = t.participantIds.includes(x.p.id); return <button key={x.p.id} type="button" className={cx('chip')} aria-pressed={on} disabled={!data.canWrite} style={{ height: 30, padding: '0 11px' }} onClick={() => attempt(() => experiences.toggleTransport(t.id, x.p.id))}>{on && <Icon name="check" size={12} />}{fullName(x.c)}</button> })}</div>
          {!data.pars.length && <div className="small faint">No participants yet.</div>}
        </div>}
      </Panel>
    })}
    {data.list.length > 0 && <div className="row gap8 small muted"><Badge tone="gold" plain>Demo</Badge>Providers and times are placeholders until bookings are confirmed.</div>}
    {adding && <AddTransportModal e={e} onClose={() => setAdding(false)} />}
    {reminder && <NewTask onClose={() => setReminder(null)} defaults={{ title: `Reminder: ${reminder.label}`, description: `Send departure details for ${reminder.label} (${reminder.from} → ${reminder.to}). Departs ${instant(reminder.departAt, e.timezone)}. Reminder emails are previews only.`, related: { type: 'experience', id: e.id }, division: e.division, priority: 'medium', dueDate: addDays(dateInTz(reminder.departAt, e.timezone), -3), projectId: projectFor(e.id) }} />}
  </div>
}

function AddTransportModal({ e, onClose }: { e: Experience; onClose: () => void }) {
  const [f, setF] = useState({ label: '', provider: '', mode: 'coach' as Transport['mode'], from: '', to: '', tz: e.timezone, departDate: e.startDate, departTime: '09:00', arriveDate: e.startDate, arriveTime: '11:00', seats: String(e.capacity), notes: '' })
  const set = (p: Partial<typeof f>) => setF(x => ({ ...x, ...p }))
  const dep = f.departDate && f.departTime ? zonedToISO(f.departDate, f.departTime, f.tz) : ''
  const arr = f.arriveDate && f.arriveTime ? zonedToISO(f.arriveDate, f.arriveTime, f.tz) : ''
  const err = !f.label.trim() ? 'Add a label' : !f.from.trim() || !f.to.trim() ? 'Add where it leaves from and goes to' : !dep || !arr ? 'Set departure and arrival' : arr <= dep ? 'Arrival must be after departure' : !(Number(f.seats) > 0) ? 'Enter the number of seats' : ''
  const save = () => { if (err) return; if (attempt(() => { experiences.addTransport({ experienceId: e.id, label: f.label.trim(), provider: f.provider.trim() || 'To be confirmed (demo)', mode: f.mode, departAt: dep, arriveAt: arr, from: f.from.trim(), to: f.to.trim(), seats: Math.round(Number(f.seats)), notes: f.notes.trim() }); return true }, `${f.label} added`)) onClose() }
  return <Modal open onClose={onClose} size="wide" title="Add transport" sub="Fictional booking records. Nothing is purchased." footer={<><span className="small" style={{ color: 'var(--bad)', marginRight: 'auto' }}>{f.label && err}</span><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="experiences.write" disabled={!!err} onClick={save}>Add transport</Btn></>}>
    <div className="form-grid">
      <Field label="Label" className="full"><input className="input" data-autofocus value={f.label} onChange={ev => set({ label: ev.target.value })} placeholder="e.g. Coach Cox's Bazar → Dhaka airport" /></Field>
      <Field label="Mode"><select className="select" value={f.mode} onChange={ev => set({ mode: ev.target.value as Transport['mode'] })}>{MODES.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</select></Field>
      <Field label="Provider"><input className="input" value={f.provider} onChange={ev => set({ provider: ev.target.value })} placeholder="e.g. Ground partner (demo)" /></Field>
      <Field label="From"><input className="input" value={f.from} onChange={ev => set({ from: ev.target.value })} /></Field>
      <Field label="To"><input className="input" value={f.to} onChange={ev => set({ to: ev.target.value })} /></Field>
      <Field label="Times entered in" className="full"><select className="select" value={f.tz} onChange={ev => set({ tz: ev.target.value })}><option value={e.timezone}>{tzLabel(e.timezone, f.departDate)} · local to the retreat</option>{e.timezone !== ORG_TZ && <option value={ORG_TZ}>{tzLabel(ORG_TZ, f.departDate)} · Northern Virginia</option>}</select></Field>
      <Field label="Departs"><div className="row gap4"><input type="date" className="input" value={f.departDate} onChange={ev => set({ departDate: ev.target.value, arriveDate: f.arriveDate < ev.target.value ? ev.target.value : f.arriveDate })} /><input type="time" className="input" style={{ width: 120 }} value={f.departTime} onChange={ev => set({ departTime: ev.target.value })} /></div></Field>
      <Field label="Arrives"><div className="row gap4"><input type="date" className="input" value={f.arriveDate} min={f.departDate} onChange={ev => set({ arriveDate: ev.target.value })} /><input type="time" className="input" style={{ width: 120 }} value={f.arriveTime} onChange={ev => set({ arriveTime: ev.target.value })} /></div></Field>
      <Field label="Seats"><input type="number" min={1} className="input" value={f.seats} onChange={ev => set({ seats: ev.target.value })} /></Field>
      <Field label="Notes" className="full"><textarea className="textarea" style={{ minHeight: 56 }} value={f.notes} onChange={ev => set({ notes: ev.target.value })} /></Field>
    </div>
  </Modal>
}
