// Sahra & Strength workspace: overview, Fajr Move Club classes, passes, coaching pipeline and attendance reporting.
import { useMemo, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { CoachingClient, PassType, Session } from '@/data/types'
import {
  PageHeader, Tabs, Btn, Badge, Status, Verified, Simulated, Avatar, UserAvatar, Stat, Panel, Empty, Callout, Capacity, Modal, Drawer, Field, KV,
  DataTable, Kanban, Seg, SearchInput, Switch, attempt, confirm, useLocalState, type Column,
} from '@/ui/kit'
import { BarChart, Legend, HBars, DIV_COLORS } from '@/ui/charts'
import { ContactLink } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { useDB, getDB } from '@/data/db'
import { programmes, experiences, analytics, finance, core } from '@/services'
import { navigate, setQuery } from '@/lib/router'
import { addDays, dateInTz, fmtDate, fmtMoney, fmtMoneyList, fmtPct, fullName, major, relDay, startOfWeek, timeInTz, toMinor, today, weekday, zonedToISO, plural } from '@/lib/format'
import { ContactPicker, MASJID_IDS, WEEKDAYS, fajrSessions, isLive, isPast, locName, sessionTime } from './shared'

type TabId = 'overview' | 'classes' | 'passes' | 'coaching' | 'attendance'
const STAGE_LABEL: Record<CoachingClient['stage'], string> = { enquiry: 'Enquiry', consultation: 'Consultation', onboarding: 'Onboarding', active: 'Active', paused: 'Paused', completed: 'Completed' }
const MASJID_COLORS = ['var(--div-strength)', 'var(--gold)', 'var(--div-strikers)', 'var(--rust)']
const DEC_VERIFIED = { verified: true, fields: ['weekday', 'masjid', 'time'], source: 'sahraandsoul.com/fajrmoveclub', checkedAt: '2026-12-29T15:00:00.000Z', note: 'December 2026 schedule as published on the Fajr Move Club page.' }
const PRICE_NOTE = 'Listed on the Fajr Move Club page, Dec 29 2026; confirm before production.'

export default function Strength({ query }: PageProps) {
  const tab = (query.get('tab') as TabId) || 'overview'
  const counts = useDB(d => ({
    upcoming: d.sessions.filter(s => s.kind === 'fajr' && s.status === 'scheduled' && !isPast(s)).length,
    passes: d.passes.filter(p => p.status === 'active' && (!p.expiresAt || p.expiresAt > new Date().toISOString())).length,
    coaching: d.coachingClients.filter(c => c.stage !== 'completed').length,
  }))
  return <>
    <PageHeader title="Sahra & Strength" sub="Coaching with Ameena, Fajr Move Club classes, passes and check-in."
      crumbs={[{ label: 'Divisions' }, { label: 'Sahra & Strength' }]}
      actions={<>
        <Btn size="sm" icon="calendar" to="/strength?tab=classes">Schedule</Btn>
        <Btn size="sm" variant="primary" icon="qr" to="/strength/checkin">Open check-in</Btn>
      </>} />
    <Tabs<TabId> value={tab} onChange={t => setQuery({ tab: t === 'overview' ? undefined : t, session: undefined, pass: undefined })} tabs={[
      { id: 'overview', label: 'Overview' },
      { id: 'classes', label: 'Classes', count: counts.upcoming },
      { id: 'passes', label: 'Passes', count: counts.passes },
      { id: 'coaching', label: 'Coaching', count: counts.coaching },
      { id: 'attendance', label: 'Attendance' },
    ]} />
    <div className="mt16">
      {tab === 'overview' && <Overview />}
      {tab === 'classes' && <Classes />}
      {tab === 'passes' && <Passes />}
      {tab === 'coaching' && <Coaching />}
      {tab === 'attendance' && <AttendanceReport />}
    </div>
    <SessionDrawer id={query.get('session')} onClose={() => setQuery({ session: undefined })} />
    <PassDrawer id={query.get('pass')} onClose={() => setQuery({ pass: undefined })} />
  </>
}

// ================================================================== Overview
function Overview() {
  const v = useDB(d => {
    const now = new Date().toISOString(), t = today()
    const wk = analytics.periodFor('week'), month = analytics.periodFor('month')
    const fajr = d.sessions.filter(s => s.kind === 'fajr')
    const weekSessions = fajr.filter(s => s.status === 'scheduled' && dateInTz(s.start) >= wk.from && dateInTz(s.start) <= wk.to)
    const weekIds = new Set(weekSessions.map(s => s.id))
    const fajrIds = new Set(fajr.map(s => s.id))
    const upcoming = d.sessions.filter(s => s.division === 'strength' && s.status === 'scheduled' && s.end > now).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 7)
    const recent = d.attendance.filter(a => a.sessionId && fajrIds.has(a.sessionId)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)
    const tasks = d.tasks.filter(x => x.division === 'strength' && x.status !== 'done').sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9')).slice(0, 6)
    return {
      activeClients: d.coachingClients.filter(c => c.stage === 'active').length,
      pipeline: d.coachingClients.filter(c => ['enquiry', 'consultation', 'onboarding'].includes(c.stage)).length,
      activePasses: d.passes.filter(p => p.status === 'active' && (!p.expiresAt || p.expiresAt > now)).length,
      expiring: d.passes.filter(p => p.status === 'active' && p.expiresAt && p.expiresAt > now && p.expiresAt <= addDays(t, 3) + 'T23:59').length,
      weekClasses: weekSessions.length, weekHeld: weekSessions.filter(isPast).length,
      weekAtt: d.attendance.filter(a => a.sessionId && weekIds.has(a.sessionId)).length,
      rev: finance.revenue(month, { division: 'strength' }, d),
      upcoming, recent, tasks,
    }
  })
  const trend = useDB(d => analytics.attendanceByWeek('fajr', 8, d))
  const avg = trend.reduce((a, w) => a + w.value, 0) / Math.max(1, trend.reduce((a, w) => a + w.sessions, 0))

  return <div className="col gap16">
    <div className="stats">
      <Stat label="Active coaching clients" value={v.activeClients} hint={`${v.pipeline} in the pipeline`} onClick={() => setQuery({ tab: 'coaching' })} />
      <Stat label="Active passes" value={v.activePasses} hint={`${v.expiring} expire within 3 days`} onClick={() => setQuery({ tab: 'passes' })} />
      <Stat label="Classes this week" value={v.weekClasses} hint={`${v.weekHeld} held · ${v.weekAtt} check-ins`} onClick={() => setQuery({ tab: 'classes' })} />
      <Stat label="Revenue this month" value={fmtMoneyList(v.rev.byCurrency)} hint={<><Simulated>Simulated</Simulated> {plural(v.rev.count, 'payment')}</>} to="/finance" />
    </div>
    <div className="grid g-main">
      <div className="col gap16">
        <Panel title="Fajr Move Club attendance" sub="Check-ins per week, last 8 weeks" actions={<Btn size="xs" variant="ghost" onClick={() => setQuery({ tab: 'attendance' })}>Report</Btn>}>
          <BarChart height={190} labels={trend.map(w => w.key)} axisLabels={i => fmtDate(trend[i].key)} series={[{ key: 'att', label: 'Check-ins', color: DIV_COLORS.strength, values: trend.map(w => w.value) }]} />
          <div className="row small muted mt8"><span>{trend.reduce((a, w) => a + w.sessions, 0)} classes held</span><span className="faint">·</span><span>{avg.toFixed(1)} people per class on average</span></div>
        </Panel>
        <Panel title="Upcoming sessions" tight actions={<Btn size="xs" variant="ghost" to="/calendar">Calendar</Btn>}>
          <div className="divide">{v.upcoming.map(s => <UpcomingRow key={s.id} s={s} />)}</div>
          {!v.upcoming.length && <Empty title="Nothing scheduled" />}
        </Panel>
      </div>
      <div className="col gap16">
        <Panel title="Recent check-ins" tight actions={<Btn size="xs" variant="ghost" to="/strength/checkin">Check-in</Btn>}>
          <div className="divide">{v.recent.map(a => <RecentCheckIn key={a.id} id={a.id} />)}</div>
          {!v.recent.length && <Empty title="No check-ins yet" />}
        </Panel>
        <Panel title="Open tasks" tight actions={<Btn size="xs" variant="ghost" to="/operations">All tasks</Btn>}>
          <div className="divide">{v.tasks.map(t => <a key={t.id} href={`#/operations?task=${t.id}`} className="list-row">
            <Icon name={t.status === 'blocked' ? 'warn' : 'checks'} />
            <div className="grow" style={{ minWidth: 0 }}><div className="ellipsis">{t.title}</div><div className="xs faint">{t.dueDate ? relDay(t.dueDate) : 'No due date'} · <Status value={t.priority} /></div></div>
            <UserAvatar id={t.assigneeId} />
          </a>)}</div>
          {!v.tasks.length && <Empty title="No open tasks" />}
        </Panel>
      </div>
    </div>
  </div>
}
function UpcomingRow({ s }: { s: Session }) {
  const info = useDB(d => {
    const st = programmes.sessionStats(s, d)
    const cc = s.clientId ? d.coachingClients.find(c => c.id === s.clientId) : undefined
    return { st, loc: locName(d, s.locationId), client: cc ? fullName(d.contacts.find(c => c.id === cc.contactId)) : '' }
  }, [s])
  const day = dateInTz(s.start)
  return <div className="list-row">
    <div style={{ width: 56, flex: 'none' }}><div className="xs faint">{['Today', 'Tomorrow'].includes(relDay(day)) ? relDay(day) : WEEKDAYS[weekday(day)]}</div><div className="strong tnum small">{timeInTz(s.start)}</div></div>
    <div className="grow" style={{ minWidth: 0 }}>
      <div className="ellipsis">{s.kind === 'fajr' ? `Fajr Move Club · ${info.loc}` : `${s.title}${info.client ? ` · ${info.client}` : ''}`}</div>
      <div className="xs faint ellipsis">{fmtDate(day, { weekday: true })} · {s.kind === 'fajr' ? `${info.st.registered} registered` : info.loc}{s.kind === 'fajr' && <> · <Verified compact v={{ verified: s.verified, fields: [], note: s.notes }} /></>}</div>
    </div>
    {s.kind === 'fajr'
      ? <Btn size="xs" icon="qr" onClick={() => navigate(`/strength/checkin/${s.id}`)}>Check in</Btn>
      : s.clientId ? <Btn size="xs" variant="ghost" onClick={() => navigate(`/strength/clients/${s.clientId}`)}>Client</Btn> : null}
  </div>
}
function RecentCheckIn({ id }: { id: string }) {
  const r = useDB(d => {
    const a = d.attendance.find(x => x.id === id)!
    const s = d.sessions.find(x => x.id === a.sessionId)
    const p = a.passId ? d.passes.find(x => x.id === a.passId) : undefined
    return { a, name: fullName(d.contacts.find(c => c.id === a.contactId)), loc: locName(d, s?.locationId), pass: p ? programmes.passType(p.passTypeId, d).name : 'Drop-in' }
  }, [id])
  return <a href={`#/community/${r.a.contactId}`} className="list-row">
    <Avatar name={r.name} />
    <div className="grow" style={{ minWidth: 0 }}><div className="ellipsis">{r.name}</div><div className="xs faint ellipsis">{r.loc} · {r.pass}</div></div>
    <span className="xs faint tnum">{relDay(dateInTz(r.a.at))}, {timeInTz(r.a.at)}</span>
  </a>
}

// ================================================================== Classes
function Classes() {
  const [when, setWhen] = useLocalState<'upcoming' | 'past' | 'all'>('strength.classes.when', 'upcoming')
  const [loc, setLoc] = useState('all')
  const [creating, setCreating] = useState(false)
  const masjids = useDB(d => MASJID_IDS.map(id => d.locations.find(l => l.id === id)!).filter(Boolean))
  const rows = useDB(d => {
    const list = fajrSessions(d).filter(s => (loc === 'all' || s.locationId === loc) && (when === 'all' || (when === 'past' ? isPast(s) : !isPast(s))))
    if (when !== 'upcoming') list.reverse()
    return list.map(s => ({ s, ...programmes.sessionStats(s, d), waitlisted: d.registrations.filter(r => r.sessionId === s.id && r.status === 'waitlisted').length, loc: locName(d, s.locationId) }))
  }, [when, loc])
  type Row = typeof rows[number]
  const cols: Column<Row>[] = [
    { key: 'date', header: 'Date', sort: r => r.s.start, render: r => <div><div className="strong">{fmtDate(dateInTz(r.s.start), { weekday: true })}</div><div className="xs faint">{relDay(dateInTz(r.s.start))}</div></div> },
    { key: 'loc', header: 'Masjid', sort: r => r.loc, render: r => r.loc },
    { key: 'time', header: 'Time', render: r => <span className="tnum">{sessionTime(r.s)}</span>, hideBelow: 900 },
    { key: 'status', header: 'Status', render: r => <div className="row gap4">{r.s.status === 'cancelled' ? <Status value="cancelled" /> : isLive(r.s) ? <Badge tone="ok">In progress</Badge> : isPast(r.s) ? <Badge>Held</Badge> : <Status value="scheduled" />}<Verified compact v={{ verified: r.s.verified, fields: [], note: r.s.notes }} /></div> },
    { key: 'reg', header: 'Registered', num: true, sort: r => r.registered, render: r => <span>{r.registered}{r.waitlisted ? <span className="faint"> +{r.waitlisted} waitlist</span> : ''}</span> },
    { key: 'att', header: 'Attendance', sort: r => r.attended, width: 170, render: r => isPast(r.s) || isLive(r.s) ? <Capacity taken={r.attended} capacity={r.capacity} /> : <span className="faint small">Cap {r.capacity}</span> },
    { key: 'act', header: '', width: 100, render: r => r.s.status === 'scheduled' ? <Btn size="xs" icon="qr" onClick={e => { e.stopPropagation(); navigate(`/strength/checkin/${r.s.id}`) }}>Check in</Btn> : null },
  ]
  return <div className="col gap16">
    <Panel title="Fajr Move Club schedule" sub="Class runs about 6:30–7:30 am after Fajr; iqama varies by masjid." actions={<Btn size="sm" icon="plus" perm="classes.write" onClick={() => setCreating(true)}>New recurring class</Btn>}>
      <div className="grid g4" style={{ gap: 10 }}>
        {[[0, 'loc_mic'], [2, 'loc_mas'], [3, 'loc_mcl'], [6, 'loc_dah']].map(([wd, id]) => { const l = masjids.find(m => m.id === id); return <div key={id} style={{ border: '1px solid var(--line)', borderRadius: 8, padding: '10px 12px' }}>
          <div className="eyebrow">{['Sundays', '', 'Tuesdays', 'Wednesdays', '', '', 'Saturdays'][wd as number]}</div>
          <div className="strong mt4">{l?.name}</div><div className="xs faint">{l?.city}</div>
        </div> })}
      </div>
      <div className="row wrap mt12 small muted"><Verified v={DEC_VERIFIED} /><span>December 2026 schedule verified on sahraandsoul.com (Dec 29, 2026). Later months are demo sessions until the new schedule is published.</span></div>
    </Panel>
    <DataTable rows={rows} columns={cols} rowKey={r => r.s.id} onRowClick={r => setQuery({ session: r.s.id })} pageSize={20}
      toolbar={<div className="filters" style={{ padding: '10px 12px 0' }}>
        <Seg value={when} onChange={setWhen} options={[{ id: 'upcoming', label: 'Upcoming' }, { id: 'past', label: 'Past' }, { id: 'all', label: 'All' }]} label="When" />
        <select className="select sm" style={{ width: 210 }} value={loc} onChange={e => setLoc(e.target.value)} aria-label="Masjid"><option value="all">All masjids</option>{masjids.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <span className="end xs faint">Capacity 30 per class (demo). When a class is full, new registrations join a waitlist.</span>
      </div>}
      mobileCard={r => <div><div className="row between"><span className="strong">{fmtDate(dateInTz(r.s.start), { weekday: true })}</span>{r.s.status === 'cancelled' ? <Status value="cancelled" /> : <Verified compact v={{ verified: r.s.verified, fields: [] }} />}</div><div className="small">{r.loc}</div><div className="kv"><span>{sessionTime(r.s)}</span><span>{r.registered} registered</span><span>{r.attended}/{r.capacity} attended</span></div></div>}
      empty={<Empty icon="calendar" title="No classes match" body="Change the filters or create a recurring class." />} />
    {creating && <NewClasses onClose={() => setCreating(false)} />}
  </div>
}

function NewClasses({ onClose }: { onClose: () => void }) {
  const masjids = useDB(d => d.locations.filter(l => l.kind === 'masjid'))
  const [f, setF] = useState({ title: 'Fajr Move Club', locationId: 'loc_mic', weekdays: [0] as number[], from: addDays(today(), 1), start: '06:30', end: '07:30', capacity: 30, until: addDays(today(), 56) })
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p })
  const days = useMemo(() => { const out: string[] = []; for (let d = f.from; d <= f.until && out.length < 120; d = addDays(d, 1)) if (f.weekdays.includes(weekday(d))) out.push(d); return out }, [f.from, f.until, f.weekdays])
  const clashes = useDB(d => days.flatMap(day => experiences.sessionConflicts(zonedToISO(day, f.start), zonedToISO(day, f.end), f.locationId, undefined, d).map(s => ({ day, s }))), [days, f.start, f.end, f.locationId])
  const err = !f.title.trim() ? 'Add a title.' : !f.weekdays.length ? 'Choose at least one weekday.' : f.end <= f.start ? 'End time must be after the start time.' : f.until < f.from ? 'The end date is before the first date.' : !days.length ? 'No dates fall on the chosen weekdays.' : days.length > 60 ? 'That is more than 60 classes. Shorten the range.' : f.capacity < 1 ? 'Capacity must be at least 1.' : ''
  const save = () => {
    if (err) return
    const ids = attempt(() => experiences.createSessions({ kind: 'fajr', division: 'strength', title: f.title.trim(), locationId: f.locationId, date: f.from, start: f.start, end: f.end, capacity: Number(f.capacity), coachId: 'u_ameena', recurrence: { freq: 'weekly', interval: 1, byWeekday: f.weekdays, until: f.until } }), r => `${plural(r.length, 'class', 'classes')} created`)
    if (ids) onClose()
  }
  return <Modal open onClose={onClose} title="New recurring class" size="wide" sub="Creates one session per matching date. New sessions are marked Demo until the schedule is published on the website."
    footer={<><span className="small faint grow">{days.length ? `${plural(days.length, 'class', 'classes')}: ${fmtDate(days[0])} to ${fmtDate(days[days.length - 1])}` : ''}</span><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="classes.write" disabled={!!err} onClick={save}>{clashes.length ? 'Create anyway' : 'Create classes'}</Btn></>}>
    <div className="form-grid">
      <Field label="Title" className="full"><input className="input" value={f.title} onChange={e => set({ title: e.target.value })} /></Field>
      <Field label="Masjid"><select className="select" value={f.locationId} onChange={e => set({ locationId: e.target.value })}>{masjids.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
      <Field label="Capacity"><input className="input" type="number" min={1} value={f.capacity} onChange={e => set({ capacity: Number(e.target.value) })} /></Field>
      <Field label="Weekdays" className="full"><div className="row wrap">{WEEKDAYS.map((w, i) => <button key={w} className="chip" style={{ height: 30, padding: '0 12px' }} aria-pressed={f.weekdays.includes(i)} onClick={() => set({ weekdays: f.weekdays.includes(i) ? f.weekdays.filter(x => x !== i) : [...f.weekdays, i].sort() })}>{w}</button>)}</div></Field>
      <Field label="Starts"><input className="input" type="time" value={f.start} onChange={e => set({ start: e.target.value })} /></Field>
      <Field label="Ends"><input className="input" type="time" value={f.end} onChange={e => set({ end: e.target.value })} /></Field>
      <Field label="First date"><input className="input" type="date" value={f.from} onChange={e => set({ from: e.target.value })} /></Field>
      <Field label="Repeat until"><input className="input" type="date" value={f.until} min={f.from} onChange={e => set({ until: e.target.value })} /></Field>
    </div>
    <div className="col mt12">
      {err && <Callout tone="warn">{err}</Callout>}
      {!err && clashes.length > 0 && <Callout tone="warn"><strong>{plural(clashes.length, 'conflict')} at this masjid.</strong> {clashes.slice(0, 4).map(c => `${fmtDate(c.day, { weekday: true })} (${c.s.title}, ${sessionTime(c.s)})`).join('; ')}{clashes.length > 4 ? ` and ${clashes.length - 4} more` : ''}. Times are approximate because class follows Fajr; check with the masjid before publishing.</Callout>}
      {!err && !clashes.length && <Callout tone="ok">No clashes with existing sessions at this masjid.</Callout>}
    </div>
  </Modal>
}

function SessionDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const s = useDB(d => id ? d.sessions.find(x => x.id === id) : undefined, [id])
  const v = useDB(d => {
    if (!s) return null
    const att = d.attendance.filter(a => a.sessionId === s.id)
    const regs = d.registrations.filter(r => r.sessionId === s.id && r.status !== 'cancelled')
    const people = [...new Set([...regs.map(r => r.contactId), ...att.map(a => a.contactId)])].map(cid => {
      const a = att.find(x => x.contactId === cid), r = regs.find(x => x.contactId === cid)
      const p = a?.passId ? d.passes.find(x => x.id === a.passId) : programmes.bestPass(cid, s, d)
      return { cid, name: fullName(d.contacts.find(c => c.id === cid)), a, r, pass: p ? `${programmes.passType(p.passTypeId, d).name}${a ? '' : ` · ${programmes.creditsLabel(p)}`}` : a ? 'Drop-in' : 'No valid pass' }
    }).sort((x, y) => Number(!!y.a) - Number(!!x.a) || x.name.localeCompare(y.name))
    return { people, att: att.length, regs: regs.filter(r => r.status === 'registered').length, waitlisted: regs.filter(r => r.status === 'waitlisted').length, loc: d.locations.find(l => l.id === s.locationId), coach: core.userName(s.coachId, d), clashes: experiences.sessionConflicts(s.start, s.end, s.locationId, s.id, d) }
  }, [s])
  if (!s || !v) return null
  const cancel = async () => {
    if (!await confirm({ title: 'Cancel this class?', body: <>{v.regs ? `${plural(v.regs, 'registered person', 'registered people')} would need a change notice. ` : ''}Notices are prepared as previews and are not sent. The class stays on record as cancelled.</>, confirmLabel: 'Cancel class', danger: true, cancelLabel: 'Keep class' })) return
    attempt(() => experiences.cancelSession(s.id), 'Class cancelled')
  }
  return <Drawer open onClose={onClose} wide title={`${s.title} · ${v.loc?.name ?? ''}`} sub={`${fmtDate(dateInTz(s.start), { weekday: true, year: true })} · ${sessionTime(s)}`}
    footer={<>{s.status === 'scheduled' && <Btn variant="danger" icon="x" perm="classes.write" onClick={cancel}>Cancel class</Btn>}<span className="grow" /><Btn onClick={onClose}>Close</Btn>{s.status === 'scheduled' && <Btn variant="primary" icon="qr" onClick={() => navigate(`/strength/checkin/${s.id}`)}>Check in</Btn>}</>}>
    <div className="col gap16">
      <div className="row wrap gap4">{s.status === 'cancelled' ? <Status value="cancelled" /> : isLive(s) ? <Badge tone="ok">In progress</Badge> : isPast(s) ? <Badge>Held</Badge> : <Status value="scheduled" />}<Verified v={{ verified: s.verified, fields: ['date', 'masjid'], source: 'sahraandsoul.com/fajrmoveclub', checkedAt: '2026-12-29T15:00:00.000Z', note: s.notes }} /></div>
      <div className="stats"><Stat label="Registered" value={v.regs} hint={v.waitlisted ? `${v.waitlisted} waitlisted` : 'No waitlist'} /><Stat label="Checked in" value={v.att} /><Stat label="Places left" value={Math.max(0, s.capacity - v.att)} hint={`Capacity ${s.capacity}`} /></div>
      <KV items={[['Location', v.loc ? `${v.loc.name}, ${v.loc.city}` : '—'], ['Time', `${sessionTime(s)} (after Fajr; iqama varies)`], ['Coach', v.coach], ['Schedule', s.verified ? 'On the published December 2026 schedule' : 'Demo session, not yet published'], ['Notes', s.notes ?? '—']]} />
      {v.clashes.length > 0 && <Callout tone="warn">Overlaps with {v.clashes.map(c => c.title).join(', ')} at the same masjid.</Callout>}
      <div>
        <div className="section-title">Roster <span className="faint">{v.people.length}</span></div>
        <div className="divide" style={{ border: '1px solid var(--line)', borderRadius: 8 }}>
          {v.people.map(p => <div key={p.cid} className="list-row">
            <Avatar name={p.name} />
            <div className="grow" style={{ minWidth: 0 }}><a className="strong ellipsis" style={{ display: 'block' }} href={`#/community/${p.cid}`}>{p.name}</a><div className="xs faint ellipsis">{p.pass}{p.r?.source === 'walk-in' ? ' · walk-in' : ''}</div></div>
            {p.a ? <Badge tone="ok">In {timeInTz(p.a.at)}</Badge> : p.r?.status === 'waitlisted' ? <Badge>Waitlisted</Badge> : <Badge tone="info">Registered</Badge>}
          </div>)}
          {!v.people.length && <div className="list-row faint small">No registrations yet.</div>}
        </div>
      </div>
    </div>
  </Drawer>
}

// ================================================================== Passes
const validityLabel = (pt: PassType) => pt.validity === 'day' ? 'Same day' : pt.validity === 'week' ? `${pt.validityDays ?? 7} days from first use` : 'Calendar month'
const creditsText = (pt: PassType) => pt.credits === null ? 'Unlimited classes' : pt.credits === 1 ? '1 class' : `Up to ${pt.credits} classes`

function Passes() {
  const types = useDB(d => d.passTypes)
  const [edit, setEdit] = useState<PassType | null>(null)
  const [sell, setSell] = useState(false)
  const [filter, setFilter] = useLocalState<'active' | 'expiring' | 'all'>('strength.passes.filter', 'active')
  const [q, setQ] = useState('')
  const rows = useDB(d => {
    const now = new Date().toISOString(), soon = addDays(today(), 3) + 'T23:59:59'
    return d.passes.map(p => {
      const c = d.contacts.find(x => x.id === p.contactId)
      const expired = p.status === 'active' && !!p.expiresAt && p.expiresAt <= now
      const status = expired ? 'expired' : p.status
      const expiring = status === 'active' && ((!!p.expiresAt && p.expiresAt <= soon) || (p.creditsTotal !== null && p.creditsTotal - p.creditsUsed <= 1))
      return { p, c, name: fullName(c), pt: programmes.passType(p.passTypeId, d), status, expiring, used: d.passUsage.filter(u => u.passId === p.id).length }
    }).filter(r => (filter === 'all' || (filter === 'active' ? r.status === 'active' : r.expiring)) && (!q || `${r.name} ${r.c?.email}`.toLowerCase().includes(q.toLowerCase())))
      .sort((a, b) => b.p.purchasedAt.localeCompare(a.p.purchasedAt))
  }, [filter, q])
  type Row = typeof rows[number]
  const cols: Column<Row>[] = [
    { key: 'm', header: 'Member', sort: r => r.name, render: r => <ContactLink id={r.p.contactId} sub={r.c?.email} /> },
    { key: 't', header: 'Pass', sort: r => r.pt.name, render: r => r.pt.name },
    { key: 'c', header: 'Credits', sort: r => programmes.creditsLeft(r.p), render: r => <span className="tnum">{programmes.creditsLabel(r.p)}</span> },
    { key: 'e', header: 'Expires', sort: r => r.p.expiresAt ?? '', render: r => r.p.expiresAt ? <span>{relDay(dateInTz(new Date(new Date(r.p.expiresAt).getTime() - 1000).toISOString()))}<span className="faint">, end of day</span></span> : '—' },
    { key: 's', header: 'Status', sort: r => r.status, render: r => <div className="row gap4"><Status value={r.status} />{r.expiring && <Badge tone="warn">Expiring soon</Badge>}</div> },
    { key: 'p', header: 'Bought', sort: r => r.p.purchasedAt, render: r => <span className="small muted">{fmtDate(dateInTz(r.p.purchasedAt))}</span>, hideBelow: 1000 },
  ]
  return <div className="col gap16">
    <Callout tone="info"><strong>Pass prices.</strong> $20 daily (1 class), $60 weekly (up to 4 classes), $100 unlimited monthly. {PRICE_NOTE}</Callout>
    <div className="grid g3">
      {types.map(pt => <Panel key={pt.id} title={pt.name} sub={pt.active ? 'On sale' : 'Not on sale'} actions={<Btn size="xs" icon="edit" perm="classes.write" onClick={() => setEdit(pt)}>Edit</Btn>}>
        <div className="row" style={{ alignItems: 'baseline' }}><span style={{ fontSize: 22, fontWeight: 600 }} className="tnum">{fmtMoney(pt.price)}</span><span className="small muted">{creditsText(pt)}</span></div>
        <dl className="kv-grid mt8 small" style={{ gridTemplateColumns: 'auto 1fr', margin: '8px 0 0' }}>
          <dt>Validity</dt><dd>{validityLabel(pt)}</dd>
          <dt>Locations</dt><dd>{pt.eligibleLocationIds === 'all' ? 'All four masjids' : pt.eligibleLocationIds.map(id => getDB().locations.find(l => l.id === id)?.name).join(', ')}</dd>
        </dl>
        <div className="xs faint mt8">{pt.note}</div>
      </Panel>)}
    </div>
    <DataTable rows={rows} columns={cols} rowKey={r => r.p.id} onRowClick={r => setQuery({ pass: r.p.id })}
      toolbar={<div className="filters" style={{ padding: '10px 12px 0' }}>
        <Seg value={filter} onChange={setFilter} options={[{ id: 'active', label: 'Active' }, { id: 'expiring', label: 'Expiring soon' }, { id: 'all', label: 'All' }]} label="Filter passes" />
        <SearchInput value={q} onChange={setQ} placeholder="Search members" className="grow" />
        <Btn size="sm" variant="primary" icon="wallet" perm="classes.checkin" onClick={() => setSell(true)} className="end">Sell a pass</Btn>
      </div>}
      footerNote={`${rows.length} passes · expiring soon means within 3 days or one class left`}
      mobileCard={r => <div><div className="row between"><span className="strong">{r.name}</span><Status value={r.status} /></div><div className="kv"><span>{r.pt.name}</span><span>{programmes.creditsLabel(r.p)}</span>{r.p.expiresAt && <span>Ends {fmtDate(dateInTz(r.p.expiresAt))}</span>}</div></div>}
      empty={<Empty icon="wallet" title="No passes match" body={filter === 'expiring' ? 'No passes expire in the next 3 days.' : 'Try another filter.'} />} />
    {edit && <PassTypeEditor pt={edit} onClose={() => setEdit(null)} />}
    {sell && <SellPass onClose={() => setSell(false)} />}
  </div>
}

function PassTypeEditor({ pt, onClose }: { pt: PassType; onClose: () => void }) {
  const masjids = useDB(d => d.locations.filter(l => l.kind === 'masjid'))
  const [f, setF] = useState({ ...pt, priceMajor: String(major(pt.price)), unlimited: pt.credits === null, creditsStr: String(pt.credits ?? 4) })
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p })
  const locs = f.eligibleLocationIds
  const err = !f.name.trim() ? 'Add a name.' : !(Number(f.priceMajor) >= 0) || f.priceMajor === '' ? 'Enter a price.' : !f.unlimited && !(Number(f.creditsStr) >= 1) ? 'Credits must be at least 1.' : locs !== 'all' && !locs.length ? 'Choose at least one location.' : ''
  const save = () => {
    if (err) return
    const next: PassType = { id: pt.id, name: f.name.trim(), price: { amount: toMinor(Number(f.priceMajor), pt.price.currency), currency: pt.price.currency }, credits: f.unlimited ? null : Math.round(Number(f.creditsStr)), validity: f.validity, validityDays: f.validity === 'week' ? (f.validityDays ?? 7) : f.validity === 'day' ? 1 : undefined, eligibleLocationIds: f.eligibleLocationIds, active: f.active, description: f.description, note: pt.note }
    if (attempt(() => { programmes.savePassType(next); return true }, 'Pass type saved')) onClose()
  }
  return <Modal open onClose={onClose} title={`Edit ${pt.name}`} sub="Pass rules for new sales. Existing passes keep their price, credits and expiry; eligible locations apply to every pass of this type."
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="classes.write" disabled={!!err} onClick={save}>Save pass type</Btn></>}>
    <div className="form-grid">
      <Field label="Name" className="full"><input className="input" value={f.name} onChange={e => set({ name: e.target.value })} /></Field>
      <Field label={`Price (${pt.price.currency})`}><input className="input" inputMode="decimal" value={f.priceMajor} onChange={e => set({ priceMajor: e.target.value.replace(/[^\d.]/g, '') })} /></Field>
      <Field label="Classes included"><div className="row"><input className="input" type="number" min={1} disabled={f.unlimited} value={f.unlimited ? '' : f.creditsStr} onChange={e => set({ creditsStr: e.target.value })} style={{ width: 90 }} /><label className="check"><input type="checkbox" checked={f.unlimited} onChange={e => set({ unlimited: e.target.checked })} />Unlimited</label></div></Field>
      <Field label="Validity"><select className="select" value={f.validity} onChange={e => set({ validity: e.target.value as PassType['validity'] })}><option value="day">Same day</option><option value="week">Fixed number of days</option><option value="calendar-month">Calendar month</option></select></Field>
      {f.validity === 'week' ? <Field label="Days valid" hint="Demo rule to confirm with the founder."><input className="input" type="number" min={1} value={f.validityDays ?? 7} onChange={e => set({ validityDays: Number(e.target.value) })} /></Field> : <div />}
      <Field label="Eligible locations" className="full"><div className="col gap4">
        <label className="check"><input type="checkbox" checked={locs === 'all'} onChange={e => set({ eligibleLocationIds: e.target.checked ? 'all' : masjids.map(m => m.id) })} />All locations</label>
        {locs !== 'all' && <div className="row wrap">{masjids.map(m => <label key={m.id} className="check" style={{ marginRight: 12 }}><input type="checkbox" checked={locs.includes(m.id)} onChange={e => set({ eligibleLocationIds: e.target.checked ? [...locs, m.id] : locs.filter(x => x !== m.id) })} />{m.name}</label>)}</div>}
      </div></Field>
      <Field label="Description" className="full"><input className="input" value={f.description} onChange={e => set({ description: e.target.value })} /></Field>
      <div className="full"><Switch checked={f.active} onChange={v => set({ active: v })} label="On sale" /></div>
    </div>
    <div className="mt12"><Callout tone="info">{pt.note}</Callout></div>
    {err && <div className="mt8"><Callout tone="warn">{err}</Callout></div>}
  </Modal>
}

function SellPass({ onClose, contactId }: { onClose: () => void; contactId?: string }) {
  const types = useDB(d => d.passTypes.filter(p => p.active))
  const [cid, setCid] = useState<string | undefined>(contactId)
  const [ptId, setPtId] = useState(types[0]?.id ?? '')
  const [start, setStart] = useState(today())
  const pt = types.find(t => t.id === ptId)
  const save = () => {
    if (!cid || !pt) return
    const startISO = start === today() ? new Date().toISOString() : zonedToISO(start, '05:00')
    const id = attempt(() => programmes.sellPass(cid, pt.id, startISO), `${pt.name} recorded · simulated, no card charged`)
    if (id) { onClose(); setQuery({ tab: 'passes', pass: id }) }
  }
  return <Modal open onClose={onClose} title="Sell a pass" sub="Records a simulated sale for the demonstration."
    footer={<><Simulated>Simulated sale · no card charged</Simulated><span className="grow" /><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="classes.checkin" disabled={!cid || !pt} onClick={save}>Record sale{pt ? ` · ${fmtMoney(pt.price)}` : ''}</Btn></>}>
    <div className="col gap12">
      <Field label="Member"><ContactPicker value={cid} onChange={setCid} /></Field>
      <Field label="Pass type"><div className="col gap4">{types.map(t => <label key={t.id} className="check" style={{ padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 8, background: ptId === t.id ? 'var(--surface-2)' : undefined }}>
        <input type="radio" name="pt" checked={ptId === t.id} onChange={() => setPtId(t.id)} />
        <span className="grow"><span className="strong">{t.name}</span> <span className="faint small">· {creditsText(t)} · {validityLabel(t)}</span></span><span className="tnum strong">{fmtMoney(t.price)}</span>
      </label>)}</div></Field>
      <Field label="Starts" hint="Weekly passes run from this date; monthly passes cover the calendar month."><input className="input" type="date" value={start} min={today()} onChange={e => setStart(e.target.value)} style={{ maxWidth: 180 }} /></Field>
      <Callout tone="info">A real sale would go through Stripe Checkout and a verified webhook. Here the payment is a simulated record and the confirmation email is logged as a preview, not sent. {PRICE_NOTE}</Callout>
    </div>
  </Modal>
}

function PassDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const v = useDB(d => {
    const p = id ? d.passes.find(x => x.id === id) : undefined
    if (!p) return null
    const pay = d.payments.find(x => x.id === p.paymentId)
    const usage = d.passUsage.filter(u => u.passId === p.id).sort((a, b) => b.at.localeCompare(a.at)).map(u => { const s = d.sessions.find(x => x.id === u.sessionId); return { u, s, loc: locName(d, s?.locationId) } })
    return { p, pt: programmes.passType(p.passTypeId, d), pay, usage, name: fullName(d.contacts.find(c => c.id === p.contactId)) }
  }, [id])
  if (!v) return null
  const { p, pt } = v
  return <Drawer open onClose={onClose} title={`${pt.name} · ${v.name}`} sub={`Bought ${fmtDate(dateInTz(p.purchasedAt), { year: true })}`} footer={<><Btn onClick={onClose}>Close</Btn><Btn to={`/community/${p.contactId}`} icon="user">Contact profile</Btn></>}>
    <div className="col gap16">
      <div className="stats"><Stat label="Credits" value={programmes.creditsLabel(p)} /><Stat label="Classes used" value={v.usage.length} /></div>
      <KV items={[['Member', <ContactLink id={p.contactId} />], ['Status', <Status value={p.status} />], ['Starts', p.activatedAt ? fmtDate(dateInTz(p.activatedAt), { weekday: true }) : '—'], ['Valid until', p.expiresAt ? `${fmtDate(dateInTz(new Date(new Date(p.expiresAt).getTime() - 1000).toISOString()), { weekday: true })}, end of day` : 'No expiry'], ['Payment', v.pay ? <span className="row gap4">{fmtMoney(v.pay.amount)} · {v.pay.reference} <Simulated /></span> : '—']]} />
      <div>
        <div className="section-title">Usage history</div>
        <div className="divide" style={{ border: '1px solid var(--line)', borderRadius: 8 }}>
          {v.usage.map(r => <a key={r.u.id} href={`#/strength?tab=classes&session=${r.u.sessionId}`} className="list-row">
            <Icon name="checks" />
            <div className="grow"><div>{r.loc}</div><div className="xs faint">{r.s ? fmtDate(dateInTz(r.s.start), { weekday: true }) : ''} · checked in {timeInTz(r.u.at)}</div></div>
            <span className="small tnum muted">{r.u.credits ? '−1 credit' : 'Unlimited'}</span>
          </a>)}
          {!v.usage.length && <div className="list-row faint small">Not used yet.</div>}
        </div>
      </div>
      <div className="xs faint">{pt.note}</div>
    </div>
  </Drawer>
}

// ================================================================== Coaching
function Coaching() {
  const [mode, setMode] = useLocalState<'board' | 'table'>('strength.coaching.mode', 'board')
  const [adding, setAdding] = useState(false)
  const rows = useDB(d => d.coachingClients.map(cc => ({ cc, name: fullName(d.contacts.find(c => c.id === cc.contactId)), prog: d.programmes.find(p => p.id === cc.programmeId), coach: core.userName(cc.coachId, d) })))
  type Row = typeof rows[number]
  const consultations = useDB(d => d.sessions.filter(s => s.kind === 'consultation' && s.status === 'scheduled' && s.end > new Date().toISOString()).sort((a, b) => a.start.localeCompare(b.start)).map(s => { const cc = d.coachingClients.find(c => c.id === s.clientId); return { s, cc, name: fullName(d.contacts.find(c => c.id === cc?.contactId)) } }))
  const progs = useDB(d => d.programmes.map(p => ({ p, n: d.coachingClients.filter(c => c.programmeId === p.id && c.stage !== 'completed').length })))
  const cols: Column<Row>[] = [
    { key: 'n', header: 'Client', sort: r => r.name, render: r => <div className="row"><Avatar name={r.name} /><span className="strong">{r.name}</span></div> },
    { key: 's', header: 'Stage', sort: r => programmes.STAGES.indexOf(r.cc.stage), render: r => <Status value={r.cc.stage} /> },
    { key: 'p', header: 'Programme', render: r => r.prog?.name ?? '—', hideBelow: 900 },
    { key: 'c', header: 'Coach', sort: r => r.coach, render: r => <div className="row"><UserAvatar id={r.cc.coachId} /><span className="small">{r.coach}</span></div> },
    { key: 'd', header: 'Started', sort: r => r.cc.startDate ?? '', render: r => r.cc.startDate ? fmtDate(r.cc.startDate) : <span className="faint">—</span> },
    { key: 'ci', header: 'Check-in day', render: r => r.cc.checkInDay },
    { key: 'pay', header: 'Payments', sort: r => r.cc.paymentStatus, render: r => <Status value={r.cc.paymentStatus} /> },
  ]
  const move = (cc: CoachingClient, stage: string) => attempt(() => programmes.setStage(cc.id, stage as CoachingClient['stage']), `Moved to ${STAGE_LABEL[stage as CoachingClient['stage']]}`)
  return <div className="col gap16">
    <div className="row wrap">
      <Seg value={mode} onChange={setMode} options={[{ id: 'board', label: 'Pipeline', icon: 'board' }, { id: 'table', label: 'Table', icon: 'list' }]} label="View" />
      <span className="small faint">Drag a card to change stage. Every stage change is made by a person.</span>
      <Btn size="sm" icon="plus" perm="coaching.write" className="end" onClick={() => setAdding(true)}>Add coaching client</Btn>
    </div>
    {mode === 'board'
      ? <Kanban lanes={programmes.STAGES.map(s => ({ id: s, label: STAGE_LABEL[s] }))} items={rows} laneOf={r => r.cc.stage} keyOf={r => r.cc.id}
        onMove={(r, lane) => move(r.cc, lane)} onOpen={r => navigate(`/strength/clients/${r.cc.id}`)}
        render={r => <div>
          <div className="row"><span className="strong grow ellipsis">{r.name}</span><UserAvatar id={r.cc.coachId} /></div>
          <div className="xs faint ellipsis mt4">{r.prog?.name}</div>
          <div className="row xs mt4 muted">{r.cc.stage === 'active' || r.cc.stage === 'paused' ? <><span>Check-ins {r.cc.checkInDay}</span>{r.cc.paymentStatus !== 'n/a' && <Status value={r.cc.paymentStatus} />}</> : <span>{r.cc.onboarding.filter(i => i.done).length}/{r.cc.onboarding.length} onboarding steps</span>}</div>
        </div>} />
      : <DataTable rows={rows} columns={cols} rowKey={r => r.cc.id} onRowClick={r => navigate(`/strength/clients/${r.cc.id}`)} initialSort={{ key: 's', dir: 1 }}
        mobileCard={r => <div><div className="row between"><span className="strong">{r.name}</span><Status value={r.cc.stage} /></div><div className="kv"><span>{r.coach}</span><span>{r.cc.checkInDay}</span></div></div>} />}
    <div className="grid g2">
      <Panel title="Upcoming consultations" tight>
        <div className="divide">{consultations.map(c => <a key={c.s.id} href={`#/strength/clients/${c.cc?.id ?? ''}`} className="list-row">
          <Icon name="phone" />
          <div className="grow"><div className="strong">{c.name}</div><div className="xs faint">{relDay(dateInTz(c.s.start))} · {sessionTime(c.s)} · {locName(getDB(), c.s.locationId)}</div></div>
          <UserAvatar id={c.s.coachId} />
        </a>)}</div>
        {!consultations.length && <Empty icon="phone" title="No consultations booked" />}
      </Panel>
      <Panel title="Programmes" tight>
        <div className="divide">{progs.map(({ p, n }) => <div key={p.id} className="list-row" style={{ alignItems: 'flex-start' }}>
          <div className="grow">
            <div className="row wrap gap4"><span className="strong">{p.name}</span>{p.confirmed ? <Badge tone="ok">Confirmed offering</Badge> : <Badge tone="gold">Demo</Badge>}<Status value={p.status} /></div>
            <div className="small muted mt4">{p.description}</div>
            <div className="xs faint mt4">{p.format} · {p.price ? `${fmtMoney(p.price)} demo price (prices are not published)` : 'Price not set'} · {plural(n, 'client')}{p.confirmed ? ' · Coach: Ameena, NASM Certified Personal Trainer' : ''}</div>
          </div>
        </div>)}</div>
      </Panel>
    </div>
    {adding && <AddCoachingClient onClose={() => setAdding(false)} />}
  </div>
}
function AddCoachingClient({ onClose }: { onClose: () => void }) {
  const progs = useDB(d => d.programmes)
  const coaches = useDB(d => d.users.filter(u => ['founder', 'training-coordinator', 'division-manager'].includes(u.roleId)))
  const [cid, setCid] = useState<string>()
  const [prog, setProg] = useState(progs[0]?.id ?? '')
  const [coach, setCoach] = useState('u_ameena')
  const existing = useDB(d => cid ? d.coachingClients.find(c => c.contactId === cid && c.stage !== 'completed') : undefined, [cid])
  const save = () => { if (!cid) return; const id = attempt(() => programmes.addCoachingClient(cid, prog, coach), 'Added to the coaching pipeline as an enquiry'); if (id) { onClose(); navigate(`/strength/clients/${id}`) } }
  return <Modal open onClose={onClose} title="Add coaching client" sub="Starts at the enquiry stage." footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="coaching.write" disabled={!cid || !!existing} onClick={save}>Add client</Btn></>}>
    <div className="col gap12">
      <Field label="Contact"><ContactPicker value={cid} onChange={setCid} /></Field>
      {existing && <Callout tone="warn">Already in the pipeline ({STAGE_LABEL[existing.stage]}). <a href={`#/strength/clients/${existing.id}`} onClick={onClose} style={{ textDecoration: 'underline' }}>Open their record</a>.</Callout>}
      <div className="form-grid">
        <Field label="Programme"><select className="select" value={prog} onChange={e => setProg(e.target.value)}>{progs.map(p => <option key={p.id} value={p.id}>{p.name}{p.confirmed ? '' : ' (demo)'}</option>)}</select></Field>
        <Field label="Coach"><select className="select" value={coach} onChange={e => setCoach(e.target.value)}>{coaches.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
      </div>
    </div>
  </Modal>
}

// ================================================================== Attendance reporting
function AttendanceReport() {
  const r = useDB(d => {
    const t = today(), now = new Date().toISOString()
    const weeks = Array.from({ length: 8 }, (_, i) => addDays(startOfWeek(t), -7 * (7 - i)))
    const held = d.sessions.filter(s => s.kind === 'fajr' && s.status === 'scheduled' && s.start < now && dateInTz(s.start) >= weeks[0])
    const attBy = new Map<string, number>()
    d.attendance.forEach(a => { if (a.sessionId) attBy.set(a.sessionId, (attBy.get(a.sessionId) ?? 0) + 1) })
    const masjids = MASJID_IDS.map(id => d.locations.find(l => l.id === id)!).filter(Boolean)
    const series = masjids.map((m, i) => ({ key: m.id, label: m.name, color: MASJID_COLORS[i], values: weeks.map(w => held.filter(s => s.locationId === m.id && dateInTz(s.start) >= w && dateInTz(s.start) <= addDays(w, 6)).reduce((a, s) => a + (attBy.get(s.id) ?? 0), 0)) }))
    const perMasjid = masjids.map((m, i) => {
      const ss = held.filter(s => s.locationId === m.id)
      const counts = ss.map(s => attBy.get(s.id) ?? 0)
      const total = counts.reduce((a, b) => a + b, 0)
      return { m, color: MASJID_COLORS[i], classes: ss.length, total, avg: ss.length ? total / ss.length : 0, best: Math.max(0, ...counts), fill: ss.length ? total / ss.reduce((a, s) => a + s.capacity, 0) : 0, weekday: ss[0] ? WEEKDAYS[weekday(dateInTz(ss[0].start))] : '' }
    })
    const heldIds = new Set(held.map(s => s.id))
    const dropIns = d.attendance.filter(a => a.sessionId && heldIds.has(a.sessionId) && !a.passId).length
    return { weeks, series, perMasjid, dropIns, total: perMasjid.reduce((a, x) => a + x.total, 0), classes: held.length }
  })
  const util = useDB(d => analytics.passUtilisation(d))
  return <div className="col gap16">
    <div className="stats">
      <Stat label="Classes held (8 weeks)" value={r.classes} />
      <Stat label="Check-ins" value={r.total} hint={`${(r.total / Math.max(1, r.classes)).toFixed(1)} per class`} />
      <Stat label="Drop-ins without pass" value={r.dropIns} />
      <Stat label="Busiest masjid" value={<span style={{ fontSize: 15 }}>{[...r.perMasjid].sort((a, b) => b.avg - a.avg)[0]?.m.name ?? '—'}</span>} hint="by average attendance" />
    </div>
    <Panel title="Check-ins per week by masjid" sub="Classes held in the last 8 weeks">
      <BarChart height={220} labels={r.weeks} axisLabels={i => fmtDate(r.weeks[i])} series={r.series} />
      <div className="mt8"><Legend series={r.series} /></div>
    </Panel>
    <div className="grid g2">
      <Panel title="By masjid" tight>
        <div style={{ overflowX: 'auto' }}><table className="tbl"><thead><tr><th>Masjid</th><th className="num">Classes</th><th className="num">Check-ins</th><th className="num">Average</th><th className="num">Best</th><th className="num">Fill</th></tr></thead>
          <tbody>{r.perMasjid.map(x => <tr key={x.m.id}><td><div className="row"><i style={{ width: 8, height: 8, borderRadius: 2, background: x.color, display: 'inline-block' }} /><span>{x.m.name}</span><span className="xs faint">{x.weekday}</span></div></td><td className="num">{x.classes}</td><td className="num">{x.total}</td><td className="num">{x.avg.toFixed(1)}</td><td className="num">{x.best}</td><td className="num">{fmtPct(x.fill)}</td></tr>)}</tbody></table></div>
      </Panel>
      <Panel title="Pass utilisation" sub="Classes used against credits sold, all time">
        <HBars fmt={n => fmtPct(n)} max={1} rows={util.filter(u => u.rate !== null).map(u => ({ label: u.name, value: u.rate ?? 0, note: `${u.used}/${u.avail}` }))} />
        <div className="divide mt12 small">{util.map(u => <div key={u.name} className="row between" style={{ padding: '6px 0' }}><span>{u.name}</span><span className="muted tnum">{plural(u.sold, 'pass', 'passes')} sold · {plural(u.used, 'class', 'classes')} attended{u.rate === null ? ' · unlimited' : ''}</span></div>)}</div>
        <div className="xs faint mt8">Unused credits on daily and weekly passes lapse at expiry. Pass sales are simulated.</div>
      </Panel>
    </div>
  </div>
}
