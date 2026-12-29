import { useState } from 'react'
import type { Experience, Participant } from '@/data/types'
import { useDB } from '@/data/db'
import { experiences, finance, core, workspace } from '@/services'
import { Btn, Status, Badge, Progress, SearchInput, Seg, Modal, Field, Drawer, Callout, A, attempt, toast, Empty } from '@/ui/kit'
import { ContactLink } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { setQuery } from '@/lib/router'
import { fmtDate, fmtMoney, fullName, dateInTz, csv, download, cx, fmtRange } from '@/lib/format'
import { Locked, tzLabel, clock } from '../shared'

type Filter = 'all' | 'awaiting' | 'incomplete' | 'cancelled'
const CSS = `
.xpp-head, .xpp-row { display: grid; grid-template-columns: 28px minmax(160px, 1.6fr) 112px minmax(100px, 1fr) 120px 80px minmax(60px, .6fr) 50px; gap: 10px; align-items: center; padding: 0 12px }
.xpp-head { height: 34px; font-size: 11.5px; color: var(--text-3); font-weight: 550; border-bottom: 1px solid var(--line) }
.xpp-row { min-height: 50px; border-bottom: 1px solid var(--line); cursor: pointer; transition: background var(--t) }
.xpp-row:hover, .xpp-row[aria-expanded='true'] { background: var(--surface-2) }
.xpp-row .chev { transition: transform .18s var(--ease); color: var(--text-3) } .xpp-row[aria-expanded='true'] .chev { transform: rotate(90deg) }
.xpp-x { padding: 14px 14px 16px 50px; border-bottom: 1px solid var(--line); background: color-mix(in srgb, var(--surface-2) 45%, var(--surface)); animation: slideDown .18s var(--ease) }
.xpp-x .grid { gap: 20px }
.xpp-m { display: none }
@media (max-width: 1080px) {
  .xpp-head { display: none }
  .xpp-row { grid-template-columns: 20px minmax(0, 1fr) auto; padding: 10px 12px }
  .xpp-row > .xpp-c { display: none }
  .xpp-m { display: flex; gap: 6px 12px; flex-wrap: wrap; font-size: 11.5px; color: var(--text-2); margin-top: 4px }
  .xpp-x { padding: 12px }
}`

export function ParticipantsTab({ e }: { e: Experience }) {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [preview, setPreview] = useState(false)
  const data = useDB(d => {
    const rows = d.participants.filter(p => p.experienceId === e.id).map(p => {
      const c = d.contacts.find(x => x.id === p.contactId)
      const inv = d.invoices.find(i => i.experienceId === e.id && i.contactId === p.contactId && i.status !== 'void')
      const room = d.rooms.find(r => r.id === p.roomId)
      const trs = d.transports.filter(t => p.transportIds.includes(t.id))
      const app = d.applications.find(a => a.id === p.applicationId)
      const attended = d.attendance.some(a => a.experienceId === e.id && a.contactId === p.contactId) || p.status === 'attended'
      return { p, c, inv, invStatus: inv ? finance.invoiceStatus(inv, d) : undefined, balance: inv ? finance.invoiceBalance(inv, d) : 0, room, trs, app, attended, done: p.checklist.filter(i => i.done).length }
    }).sort((a, b) => fullName(a.c).localeCompare(fullName(b.c)))
    return { rows, rooms: d.rooms.filter(r => r.experienceId === e.id), transports: d.transports.filter(t => t.experienceId === e.id), canFinance: core.can('finance.read', d), canWrite: core.can('experiences.write', d) }
  }, [e.id])
  const active = data.rows.filter(r => r.p.status !== 'cancelled')
  const rows = data.rows.filter(r => {
    if (filter === 'cancelled' ? r.p.status !== 'cancelled' : r.p.status === 'cancelled') return false
    if (filter === 'awaiting' && r.p.status !== 'pending-payment') return false
    if (filter === 'incomplete' && r.done === r.p.checklist.length) return false
    return !q || `${fullName(r.c)} ${r.c?.email} ${r.c?.city}`.toLowerCase().includes(q.toLowerCase())
  })
  const totalItems = active.reduce((a, r) => a + r.p.checklist.length, 0), doneItems = active.reduce((a, r) => a + r.done, 0)
  const exportCsv = () => {
    if (!core.can('contacts.export')) { toast('Your role cannot export contacts (needs contacts.export).', { tone: 'bad' }); return }
    download(`${e.slug}-participants.csv`, csv([['First name', 'Last name', 'Email (fictional)', 'City', 'Status', 'Checklist', 'Room', 'Transport', 'Portal'], ...active.map(r => [r.c?.firstName ?? '', r.c?.lastName ?? '', r.c?.email ?? '', r.c?.city ?? '', r.p.status, `${r.done}/${r.p.checklist.length}`, r.room?.name ?? '', r.trs.map(t => t.label).join('; '), r.p.portalAccess])]))
    toast('Participant list exported (fictional data)')
  }

  return <div className="col gap16">
    <style>{CSS}</style>
    <div className="stats">
      <div className="stat"><div className="k">Participants</div><div className="v">{active.length}<span className="faint" style={{ fontSize: 14 }}> / {e.capacity}</span></div><div className="d">{e.capacity - active.length > 0 ? `${e.capacity - active.length} places left` : 'Full'}</div></div>
      <div className="stat"><div className="k">Confirmed</div><div className="v">{active.filter(r => r.p.status === 'confirmed' || r.p.status === 'attended').length}</div><div className="d">{active.filter(r => r.p.status === 'pending-payment').length} awaiting payment</div></div>
      <div className="stat"><div className="k">Preparation</div><div className="v">{totalItems ? Math.round(doneItems / totalItems * 100) : 0}%</div><div className="d"><Progress value={doneItems} max={totalItems} /></div></div>
      <div className="stat"><div className="k">Portal active</div><div className="v">{active.filter(r => r.p.portalAccess === 'active').length}</div><div className="d">{active.filter(r => r.p.portalAccess === 'invited').length} invited, not yet signed in</div></div>
    </div>

    <div className="row wrap gap8">
      <SearchInput value={q} onChange={setQ} placeholder="Search participants" />
      <Seg value={filter} onChange={setFilter} options={[{ id: 'all', label: 'All' }, { id: 'awaiting', label: 'Awaiting payment' }, { id: 'incomplete', label: 'Checklist incomplete' }, { id: 'cancelled', label: 'Cancelled' }]} />
      <span className="grow" />
      <Btn size="sm" icon="eye" onClick={() => setPreview(true)}>Participant view</Btn>
      <Btn size="sm" icon="checks" perm="experiences.write" onClick={() => setAdding(true)} disabled={!active.length}>Add checklist item for everyone</Btn>
      <Btn size="sm" icon="download" perm="contacts.export" onClick={exportCsv} disabled={!active.length}>Export CSV</Btn>
    </div>

    <div className="tbl-wrap">
      <div className="xpp-head"><span /><span>Participant</span><span>Registration</span><span>Preparation</span><span>Payment</span><span>Portal</span><span>Room</span><span>Transport</span></div>
      {rows.map(r => { const isOpen = open === r.p.id; return <div key={r.p.id}>
        <div className="xpp-row" role="button" tabIndex={0} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.p.id)} onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setOpen(isOpen ? null : r.p.id) } }}>
          <Icon name="chevron" className="chev" />
          <div style={{ minWidth: 0 }}>
            <div onClick={ev => ev.stopPropagation()} style={{ display: 'inline-block', maxWidth: '100%' }}><ContactLink id={r.p.contactId} sub={<>{r.c?.city}{r.app && <> · {r.app.ref}</>}</>} /></div>
            <div className="xpp-m"><Status value={r.p.status} /><span>{r.done}/{r.p.checklist.length} prepared</span>{data.canFinance && r.invStatus && <span>{r.invStatus === 'paid' ? 'Paid' : `${fmtMoney({ amount: r.balance, currency: r.inv!.currency })} due`}</span>}{r.room && <span>{r.room.name}</span>}</div>
          </div>
          <span className="xpp-c"><Status value={r.p.status} />{r.attended && r.p.status !== 'attended' && <span className="xs faint"> · attended</span>}</span>
          <span className="xpp-c"><div className="row between xs tnum muted"><span>{r.done} of {r.p.checklist.length}</span>{r.done === r.p.checklist.length && <Icon name="checkCircle" size={13} style={{ color: 'var(--ok)' }} />}</div><div className="mt4"><Progress value={r.done} max={r.p.checklist.length} /></div></span>
          <span className="xpp-c">{!data.canFinance ? <span className="faint xs"><Icon name="lock" size={12} /> Finance only</span> : r.inv ? <div><Status value={r.invStatus!} /><div className="xs faint tnum mt4">{r.balance > 0 ? `${fmtMoney({ amount: r.balance, currency: r.inv.currency })} due` : 'Nothing due'}</div></div> : <span className="xs faint">No invoice yet</span>}</span>
          <span className="xpp-c"><Badge tone={r.p.portalAccess === 'active' ? 'ok' : r.p.portalAccess === 'invited' ? 'info' : 'neutral'}>{r.p.portalAccess === 'none' ? 'No access' : r.p.portalAccess === 'invited' ? 'Invited' : 'Active'}</Badge></span>
          <span className="xpp-c small ellipsis">{r.room ? r.room.name : <span className="faint">—</span>}</span>
          <span className="xpp-c small">{r.trs.length ? <span title={r.trs.map(t => t.label).join('\n')} className="row gap4"><Icon name="plane" size={13} />{r.trs.length}</span> : <span className="faint">—</span>}</span>
        </div>
        {isOpen && <ParticipantDetail e={e} r={r} rooms={data.rooms} transports={data.transports} canWrite={data.canWrite} canFinance={data.canFinance} />}
      </div> })}
      {!rows.length && <Empty icon="people" title={filter === 'cancelled' ? 'No cancelled participants' : data.rows.length ? 'No participants match' : 'No participants yet'} body={data.rows.length ? 'Try a different search or filter.' : 'Participants appear here when an application is accepted.'} action={!data.rows.length && e.applicationRequired ? <Btn size="sm" onClick={() => setQuery({ tab: 'applications' })}>Review applications</Btn> : undefined} />}
    </div>

    <Locked>Passport, health and emergency-contact details are not collected in this demo. Production: approved secure workflow, restricted access, retention policy.</Locked>

    {adding && <AddItemModal e={e} count={active.length} onClose={() => setAdding(false)} />}
    {preview && <PortalPreview e={e} rows={active} onClose={() => setPreview(false)} />}
  </div>
}

type RowT = { p: Participant; c?: { firstName: string; lastName: string; email: string; city: string }; inv?: import('@/data/types').Invoice; invStatus?: string; balance: number; room?: import('@/data/types').Room; trs: import('@/data/types').Transport[]; app?: import('@/data/types').Application; attended: boolean; done: number }

function ParticipantDetail({ e, r, rooms, transports, canWrite, canFinance }: { e: Experience; r: RowT; rooms: import('@/data/types').Room[]; transports: import('@/data/types').Transport[]; canWrite: boolean; canFinance: boolean }) {
  const sched = useDB(d => r.inv ? finance.scheduleState(r.inv, d) : [], [r.inv?.id])
  const occ = useDB(d => Object.fromEntries(rooms.map(rm => [rm.id, d.participants.filter(p => p.roomId === rm.id && p.status !== 'cancelled').length])), [rooms.length])
  const toggle = (key: string) => { if (!canWrite) { toast("Your role can't update checklists (needs experiences.write).", { tone: 'bad' }); return } attempt(() => experiences.toggleChecklist(r.p.id, key)) }
  return <div className="xpp-x">
    <div className="grid g3">
      <div>
        <div className="xp-section">Preparation checklist</div>
        <div className="checklist">{r.p.checklist.map(i => <label key={i.key}>
          <input type="checkbox" style={{ width: 15, height: 15, accentColor: 'var(--olive)' }} checked={i.done} disabled={!canWrite} onChange={() => toggle(i.key)} />
          <span className={cx('grow small', i.done && 'done')}>{i.label}</span>
          {i.done && i.doneAt && <span className="xs faint">{fmtDate(dateInTz(i.doneAt))}</span>}
        </label>)}</div>
        {r.p.checklist.some(i => /travel details|visa/i.test(i.label)) && <div className="xs faint mt8"><Icon name="lock" size={12} style={{ verticalAlign: -2 }} /> Travel documents themselves are collected through the secure workflow in production, never here.</div>}
      </div>
      <div className="col gap12">
        <div className="xp-section" style={{ marginBottom: 0 }}>Logistics</div>
        <Field label="Room"><select className="select sm" disabled={!canWrite} value={r.p.roomId ?? ''} onChange={ev => attempt(() => experiences.assignRoom(r.p.id, ev.target.value || undefined), ev.target.value ? 'Room assigned' : 'Room cleared')}>
          <option value="">Not assigned</option>{rooms.map(rm => <option key={rm.id} value={rm.id} disabled={rm.id !== r.p.roomId && (occ[rm.id] ?? 0) >= rm.capacity}>{rm.property} · {rm.name} ({occ[rm.id] ?? 0}/{rm.capacity})</option>)}</select></Field>
        <div className="field"><label>Group transport</label>{transports.length ? <div className="xp-chips">{transports.map(t => <button key={t.id} type="button" className="chip" disabled={!canWrite} aria-pressed={r.p.transportIds.includes(t.id)} onClick={() => attempt(() => experiences.toggleTransport(t.id, r.p.id))} title={`${t.from} → ${t.to}`}>{r.p.transportIds.includes(t.id) && <Icon name="check" size={12} />}{t.label}</button>)}</div> : <span className="xs faint">No group transport yet. Add it in Transportation.</span>}</div>
        <div className="form-grid" style={{ gap: 10 }}>
          <Field label="Registration"><select className="select sm" disabled={!canWrite} value={r.p.status} onChange={ev => attempt(() => experiences.setParticipantStatus(r.p.id, ev.target.value as Participant['status']), 'Status updated')}>
            <option value="confirmed">Confirmed</option><option value="pending-payment">Awaiting payment</option><option value="attended">Attended</option><option value="cancelled">Cancelled</option></select></Field>
          <Field label="Portal access"><select className="select sm" disabled={!canWrite} value={r.p.portalAccess} onChange={ev => attempt(() => experiences.setPortalAccess(r.p.id, ev.target.value as Participant['portalAccess']), ev.target.value === 'invited' ? 'Portal invitation prepared (preview, not sent)' : 'Portal access updated')}>
            <option value="none">No access</option><option value="invited">Invited</option><option value="active">Active</option></select></Field>
        </div>
      </div>
      <div className="col gap12">
        <div className="xp-section" style={{ marginBottom: 0 }}>Payment and record</div>
        {!canFinance ? <div className="xs faint"><Icon name="lock" size={12} /> Payment details need finance.read.</div>
          : r.inv ? <div className="col gap4">
            <div className="row between small"><span>Invoice {r.inv.number}</span><Status value={r.invStatus!} /></div>
            {sched.map(s => <div key={s.id} className="row between xs"><span className={cx(s.paid ? 'faint' : s.overdue ? '' : 'muted')} style={{ color: s.overdue ? 'var(--bad)' : undefined }}>{s.paid ? <Icon name="check" size={11} style={{ verticalAlign: -1, color: 'var(--ok)' }} /> : null} {s.label} · {fmtDate(s.due)}</span><span className="tnum">{fmtMoney({ amount: s.amount, currency: r.inv!.currency })}</span></div>)}
            <div className="row gap8 mt4"><Btn size="xs" onClick={() => setQuery({ tab: 'payments' })}>Payments</Btn><A to={`/finance?tab=invoices&invoice=${r.inv.id}`} className="xs muted">Open invoice</A></div>
          </div> : <div className="xs faint">No invoice yet. Draft one from the Payments tab.</div>}
        <div className="small col gap4 mt4">
          {r.app && <div className="row between"><span className="muted">Application</span><A to={`/applications/${r.app.id}`} className="strong">{r.app.ref}</A></div>}
          <div className="row between"><span className="muted">Joined</span><span>{fmtDate(dateInTz(r.p.joinedAt), { year: true })}</span></div>
          <div className="row between"><span className="muted">Attendance</span><span>{r.attended ? 'Attended' : e.endDate < new Date().toISOString().slice(0, 10) ? 'Not recorded' : 'Upcoming'}</span></div>
        </div>
      </div>
    </div>
  </div>
}

function AddItemModal({ e, count, onClose }: { e: Experience; count: number; onClose: () => void }) {
  const [label, setLabel] = useState('')
  const save = () => { if (!label.trim()) return; if (attempt(() => { experiences.addChecklistItem(e.id, label.trim()); return true }, `Added to ${count} checklists`)) onClose() }
  return <Modal open onClose={onClose} title="Add a checklist item for everyone" sub={`Added unticked to all ${count} active participants. People who already have it are skipped.`}
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save} disabled={!label.trim()}>Add item</Btn></>}>
    <Field label="Item" hint="Keep it short and actionable, e.g. Read the packing guide."><input className="input" data-autofocus value={label} onChange={ev => setLabel(ev.target.value)} onKeyDown={ev => { if (ev.key === 'Enter') save() }} /></Field>
    <div className="xp-chips mt12">{['Packing guide read', 'Roommate preference shared', 'Arrival flight shared (secure workflow)', 'Pre-retreat call attended'].map(s => <button key={s} type="button" className="chip" onClick={() => setLabel(s)}>{s}</button>)}</div>
  </Modal>
}

function PortalPreview({ e, rows, onClose }: { e: Experience; rows: RowT[]; onClose: () => void }) {
  const [pid, setPid] = useState(rows[0]?.p.id ?? '')
  const [showAll, setShowAll] = useState(false)
  const r = rows.find(x => x.p.id === pid)
  const it = useDB(d => workspace.publicApi.itinerary(e.id, d), [e.id])
  const docs = useDB(d => d.documents.filter(x => x.experienceId === e.id && (x.permission === 'participant-facing' || x.permission === 'public')), [e.id])
  return <Drawer open onClose={onClose} wide title="Participant view" sub="Preview of the participant portal · not live in the demonstration">
    <div className="row gap8 mb12"><Field label="Preview as" className="grow"><select className="select" value={pid} onChange={ev => setPid(ev.target.value)}>{rows.map(x => <option key={x.p.id} value={x.p.id}>{fullName(x.c)}</option>)}</select></Field></div>
    {!r ? <Empty icon="people" title="No participants to preview" /> : <div style={{ border: '1px solid var(--line)', borderRadius: 12, overflow: 'hidden', background: '#F4EEE5', color: '#1A1714' }}>
      <div style={{ padding: '22px 22px 16px', borderBottom: '1px solid #DCCFBC' }}>
        <div style={{ fontFamily: 'var(--brand-font)', letterSpacing: '.22em', fontSize: 12 }}>SAHRA &amp; SOUL</div>
        <div style={{ fontFamily: 'var(--brand-font)', fontSize: 22, marginTop: 10 }}>Assalamu alaikum, {r.c?.firstName}</div>
        <div style={{ fontSize: 14, color: '#4A4238', marginTop: 4 }}>{e.title} · {fmtRange(e.startDate, e.endDate)} · {e.destination}</div>
        <div style={{ fontSize: 12, color: '#8A8070', marginTop: 4 }}>Times are local: {tzLabel(e.timezone, e.startDate)}</div>
      </div>
      <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div><div style={{ fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', color: '#8A8070' }}>Your preparation</div>
          <div style={{ marginTop: 8 }}>{r.p.checklist.map(i => <div key={i.key} style={{ display: 'flex', gap: 10, padding: '6px 0', borderBottom: '1px solid #E6DCCB', fontSize: 14 }}><span style={{ width: 16, height: 16, borderRadius: 4, border: '1.5px solid #8A8070', background: i.done ? '#2A3320' : 'transparent', display: 'grid', placeItems: 'center', color: '#F4EEE5', fontSize: 10 }}>{i.done ? '✓' : ''}</span><span style={{ color: i.done ? '#8A8070' : undefined }}>{i.label.replace(' (secure workflow)', '')}</span></div>)}</div></div>
        <div><div style={{ fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', color: '#8A8070' }}>Itinerary</div>
          {it ? <div style={{ marginTop: 8 }}>{it.slice(0, showAll ? undefined : 2).map((day, i) => <div key={i} style={{ marginBottom: 10 }}><div style={{ fontFamily: 'var(--brand-font)', fontSize: 15 }}>{day.title}</div>{day.blocks.map((b, j) => <div key={j} style={{ fontSize: 13, color: '#4A4238', display: 'flex', gap: 10, padding: '3px 0' }}><span style={{ width: 76, flex: 'none', color: '#8A8070' }}>{clock(b.start)}</span><span>{b.title}{b.note && <span style={{ color: '#8A8070' }}> · {b.note}</span>}</span></div>)}</div>)}
            {it.length > 2 && <button type="button" className="btn xs" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show less' : `Show all ${it.length} days`}</button>}</div>
            : <div style={{ fontSize: 13, color: '#8A8070', marginTop: 6 }}>Your itinerary will appear here once the team publishes it.</div>}</div>
        <div><div style={{ fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', color: '#8A8070' }}>Documents for you</div>
          {docs.length ? docs.map(x => <div key={x.id} style={{ fontSize: 13, padding: '4px 0' }}>{x.name}</div>) : <div style={{ fontSize: 13, color: '#8A8070', marginTop: 6 }}>Nothing shared yet.</div>}</div>
        {r.room && <div style={{ fontSize: 13 }}>Your room: <b>{r.room.name}</b> at {r.room.property}</div>}
      </div>
    </div>}
    <div className="mt12"><Callout tone="info">Only participant-facing content appears here: internal notes, finance details and other participants' records are never shown. Portal invitations are previews; no accounts are created.</Callout></div>
    <div className="xs faint mt8">A live participant portal needs the approved portal integration and secure sign-in.</div>
  </Drawer>
}
