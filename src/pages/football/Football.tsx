// Soul Strikers FC workspace. The division's offerings are unconfirmed: everything here is demonstration data,
// with no real teams, fixtures, results or player statistics.
import { useMemo, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { Equipment, FootballMember } from '@/data/types'
import { PageHeader, Tabs, Btn, Badge, Status, Avatar, UserAvatar, Stat, Panel, Empty, Callout, DataTable, Seg, SearchInput, Menu, Field, attempt, toast, useLocalState, type Column } from '@/ui/kit'
import { BarChart, DIV_COLORS } from '@/ui/charts'
import { Icon } from '@/ui/icons'
import { useDB, getDB } from '@/data/db'
import { programmes, analytics, core } from '@/services'
import { navigate, setQuery } from '@/lib/router'
import { addDays, dateInTz, fmtDate, fullName, plural, relDay, relTime, timeInTz, today } from '@/lib/format'

type TabId = 'overview' | 'members' | 'sessions' | 'registrations' | 'equipment' | 'volunteers' | 'sponsorship' | 'announcements' | 'fixtures'
const STATUSES: FootballMember['status'][] = ['active', 'pending', 'paused', 'lapsed']
const ROLES = ['Kit lead', 'Photography', 'Carpool lead', 'First aid', 'Social media', 'Welcome lead']
const TYPE_LABEL: Record<FootballMember['membershipType'], string> = { season: 'Season', 'drop-in': 'Drop-in', volunteer: 'Volunteer' }
const CSS = `
.fc-row { display: flex; align-items: center; gap: 12px; padding: 8px 14px; min-height: 56px; width: 100%; border: 0; background: none; text-align: left; color: inherit; font: inherit; cursor: pointer }
.fc-row + .fc-row { border-top: 1px solid var(--line) }
.fc-row:hover { background: var(--surface-2) } .fc-row:disabled { cursor: default; opacity: .7 } .fc-row:disabled:hover { background: none }
.fc-tog { width: 30px; height: 30px; border-radius: 50%; border: 1.5px solid var(--line-2); display: grid; place-items: center; flex: none; color: transparent; transition: all var(--t) }
.fc-tog svg { width: 16px; height: 16px }
.fc-row[aria-pressed="true"] .fc-tog { background: var(--ok); border-color: var(--ok); color: var(--text-inv) }
.fc-ses { display: block; width: 100%; text-align: left; border: 0; background: none; padding: 9px 14px; color: inherit; font: inherit; cursor: pointer }
.fc-ses + .fc-ses { border-top: 1px solid var(--line) }
.fc-ses:hover { background: var(--surface-2) } .fc-ses[aria-current="true"] { background: var(--olive-soft) }
`

const UNCONFIRMED = <Callout tone="warn"><strong>Unconfirmed offering.</strong> Soul Strikers FC's groups, sessions, venue and fees are not published yet. Everything here is demonstration data: no real teams, fixtures, match results or player statistics are shown. All demo members are adults.</Callout>

export default function Football({ params, query }: PageProps) {
  const tab = ((query.get('tab') || params[0]) as TabId) || 'overview'
  const counts = useDB(d => ({ members: d.footballMembers.length, pending: d.footballMembers.filter(m => m.status === 'pending').length + d.applications.filter(a => a.kind === 'football' && ['new', 'under-review', 'info-requested'].includes(a.status)).length }))
  return <>
    <style>{CSS}</style>
    <PageHeader title="Soul Strikers FC" sub="Members, training sessions, attendance, equipment and volunteers."
      crumbs={[{ label: 'Divisions' }, { label: 'Soul Strikers FC' }]}
      meta={<Badge tone="gold">Unconfirmed offering · demo data</Badge>}
      actions={<Btn size="sm" variant="primary" icon="checks" onClick={() => setQuery({ tab: 'sessions' })}>Take attendance</Btn>} />
    <Tabs<TabId> value={tab} onChange={t => setQuery({ tab: t === 'overview' ? undefined : t, session: undefined })} tabs={[
      { id: 'overview', label: 'Overview' }, { id: 'members', label: 'Members', count: counts.members }, { id: 'sessions', label: 'Sessions & attendance' },
      { id: 'registrations', label: 'Registrations', count: counts.pending }, { id: 'equipment', label: 'Equipment' }, { id: 'volunteers', label: 'Volunteers' },
      { id: 'sponsorship', label: 'Sponsorship' }, { id: 'announcements', label: 'Announcements' }, { id: 'fixtures', label: 'Fixtures' },
    ]} />
    <div className="mt16 col gap16">
      {UNCONFIRMED}
      {tab === 'overview' && <Overview />}
      {tab === 'members' && <Members />}
      {tab === 'sessions' && <SessionsTab sessionId={query.get('session')} />}
      {tab === 'registrations' && <Registrations />}
      {tab === 'equipment' && <EquipmentTab />}
      {tab === 'volunteers' && <Volunteers />}
      {tab === 'sponsorship' && <Sponsorship />}
      {tab === 'announcements' && <Announcements />}
      {tab === 'fixtures' && <Panel><Empty icon="flag" title="No fixtures confirmed" body="Soul Strikers FC has not published any fixtures, opponents or results. Nothing is listed here until the founder confirms real fixtures." /></Panel>}
    </div>
  </>
}

const memberName = (m: FootballMember) => fullName(getDB().contacts.find(c => c.id === m.contactId))

// ================================================================== Overview
function Overview() {
  const v = useDB(d => {
    const t = today(), in30 = addDays(t, 30), now = new Date().toISOString()
    const ms = d.footballMembers
    const renewals = ms.filter(m => m.renewalDue && m.renewalDue <= in30 && m.status !== 'lapsed').sort((a, b) => a.renewalDue!.localeCompare(b.renewalDue!))
    return {
      active: ms.filter(m => m.status === 'active').length, pending: ms.filter(m => m.status === 'pending').length, lapsed: ms.filter(m => m.status === 'lapsed').length, paused: ms.filter(m => m.status === 'paused').length,
      renewals, overdue: renewals.filter(m => m.renewalDue! < t).length,
      upcoming: d.sessions.filter(s => s.kind === 'football' && s.status === 'scheduled' && s.end > now).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 5),
      volunteers: ms.filter(m => m.volunteerRoles.length),
    }
  })
  const trend = useDB(d => analytics.attendanceByWeek('football', 8, d))
  const held = trend.reduce((a, w) => a + w.sessions, 0)
  return <>
    <div className="stats">
      <Stat label="Active members" value={v.active} onClick={() => setQuery({ tab: 'members' })} />
      <Stat label="Pending" value={v.pending} hint="awaiting a coordinator" onClick={() => setQuery({ tab: 'registrations' })} />
      <Stat label="Lapsed or paused" value={v.lapsed + v.paused} hint={`${v.lapsed} lapsed · ${v.paused} paused`} />
      <Stat label="Renewals due in 30 days" value={v.renewals.length} hint={v.overdue ? `${v.overdue} already past due` : 'none past due'} />
    </div>
    <div className="grid g-main">
      <div className="col gap16">
        <Panel title="Training attendance" sub="Members marked present per week (demo sessions)">
          <BarChart height={180} labels={trend.map(w => w.key)} axisLabels={i => fmtDate(trend[i].key)} series={[{ key: 'a', label: 'Present', color: DIV_COLORS.strikers, values: trend.map(w => w.value) }]} />
          <div className="small muted mt8">{held} sessions held · {(trend.reduce((a, w) => a + w.value, 0) / Math.max(1, held)).toFixed(1)} present on average. Attendance counts only; no player statistics are kept.</div>
        </Panel>
        <Panel title="Upcoming sessions" tight>
          <div className="divide">{v.upcoming.map(s => <div key={s.id} className="list-row">
            <Icon name="ball" />
            <div className="grow"><div className="strong">{s.title}</div><div className="xs faint">{fmtDate(dateInTz(s.start), { weekday: true })} · {timeInTz(s.start)}–{timeInTz(s.end)} · {getDB().locations.find(l => l.id === s.locationId)?.name} · Demo schedule</div></div>
            <Btn size="xs" onClick={() => setQuery({ tab: 'sessions', session: s.id })}>Attendance</Btn>
          </div>)}</div>
          {!v.upcoming.length && <Empty title="No sessions scheduled" />}
        </Panel>
      </div>
      <div className="col gap16">
        <Panel title="Renewals due" tight sub="Season memberships, next 30 days">
          <div className="divide">{v.renewals.slice(0, 8).map(m => <a key={m.id} href={`#/football/players/${m.id}`} className="list-row">
            <Avatar name={memberName(m)} />
            <div className="grow"><div className="ellipsis">{memberName(m)}</div><div className="xs faint">{m.group}</div></div>
            <span className="small" style={{ color: m.renewalDue! < today() ? 'var(--bad)' : undefined }}>{relDay(m.renewalDue!)}</span>
          </a>)}</div>
          {!v.renewals.length && <Empty title="No renewals due" />}
        </Panel>
        <Panel title="Volunteers" tight actions={<Btn size="xs" variant="ghost" onClick={() => setQuery({ tab: 'volunteers' })}>Manage</Btn>}>
          <div className="divide">{v.volunteers.map(m => <a key={m.id} href={`#/football/players/${m.id}`} className="list-row">
            <Avatar name={memberName(m)} /><span className="grow ellipsis">{memberName(m)}</span><span className="row gap4">{m.volunteerRoles.map(r => <span key={r} className="chip">{r}</span>)}</span>
          </a>)}</div>
          {!v.volunteers.length && <Empty title="No volunteer roles assigned" />}
        </Panel>
      </div>
    </div>
  </>
}

// ================================================================== Members
function Members() {
  const [status, setStatus] = useLocalState<'all' | FootballMember['status']>('football.members.status', 'all')
  const [group, setGroup] = useState('all')
  const [type, setType] = useState('all')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string[]>([])
  const groups = useDB(d => [...new Set(d.footballMembers.map(m => m.group))].sort())
  const rows = useDB(d => d.footballMembers.map(m => { const c = d.contacts.find(x => x.id === m.contactId); return { m, c, name: fullName(c) } })
    .filter(r => (status === 'all' || r.m.status === status) && (group === 'all' || r.m.group === group) && (type === 'all' || r.m.membershipType === type) && (!q || `${r.name} ${r.c?.email ?? ''}`.toLowerCase().includes(q.toLowerCase()))), [status, group, type, q])
  type Row = typeof rows[number]
  const t = today()
  const cols: Column<Row>[] = [
    { key: 'n', header: 'Player', sort: r => r.name, render: r => <div className="row"><Avatar name={r.name} /><div style={{ minWidth: 0 }}><div className="strong ellipsis">{r.name}</div><div className="xs faint ellipsis">{r.c?.email}</div></div></div> },
    { key: 'g', header: 'Group', sort: r => r.m.group, render: r => r.m.group },
    { key: 't', header: 'Membership', sort: r => r.m.membershipType, render: r => TYPE_LABEL[r.m.membershipType] },
    { key: 's', header: 'Status', sort: r => STATUSES.indexOf(r.m.status), render: r => <Status value={r.m.status} /> },
    { key: 'r', header: 'Renewal due', sort: r => r.m.renewalDue ?? '9', render: r => r.m.renewalDue ? <span style={{ color: r.m.renewalDue < t && r.m.status === 'active' ? 'var(--bad)' : undefined }}>{relDay(r.m.renewalDue)}</span> : <span className="faint">—</span> },
    { key: 'v', header: 'Volunteer roles', render: r => r.m.volunteerRoles.length ? <span className="row gap4 wrap">{r.m.volunteerRoles.map(x => <span key={x} className="chip">{x}</span>)}</span> : <span className="faint">—</span>, hideBelow: 1000 },
  ]
  const bulkSet = (ids: string[], s: FootballMember['status']) => {
    const prev = ids.map(id => [id, getDB().footballMembers.find(m => m.id === id)!.status] as const).filter(([, p]) => p !== s)
    try { prev.forEach(([id]) => programmes.setMemberStatus(id, s)) } catch (e) { toast((e as Error).message, { tone: 'bad' }); return }
    setSel([])
    toast(`${plural(prev.length, 'member')} set to ${s}`, { action: { label: 'Undo', onClick: () => attempt(() => prev.forEach(([id, p]) => programmes.setMemberStatus(id, p)), 'Status change undone') } })
  }
  return <DataTable rows={rows} columns={cols} rowKey={r => r.m.id} onRowClick={r => navigate(`/football/players/${r.m.id}`)} selectable selected={sel} onSelect={setSel} initialSort={{ key: 'n', dir: 1 }}
    toolbar={<div className="filters" style={{ padding: '10px 12px 0' }}>
      <Seg value={status} onChange={setStatus} options={[{ id: 'all', label: 'All' }, ...STATUSES.map(s => ({ id: s, label: s[0].toUpperCase() + s.slice(1) }))]} label="Status" />
      <select className="select sm" style={{ width: 170 }} value={group} onChange={e => setGroup(e.target.value)} aria-label="Group"><option value="all">All groups</option>{groups.map(g => <option key={g}>{g}</option>)}</select>
      <select className="select sm" style={{ width: 150 }} value={type} onChange={e => setType(e.target.value)} aria-label="Membership type"><option value="all">All memberships</option>{Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <SearchInput value={q} onChange={setQ} placeholder="Search players" className="grow" />
    </div>}
    bulk={ids => <Menu items={STATUSES.map(s => ({ label: `Set to ${s}`, onClick: () => bulkSet(ids, s), perm: 'football.write' as const }))} trigger={p => <Btn size="xs" icon="edit" perm="football.write" {...p}>Change status</Btn>} />}
    mobileCard={r => <div><div className="row between"><span className="strong">{r.name}</span><Status value={r.m.status} /></div><div className="kv"><span>{r.m.group}</span><span>{TYPE_LABEL[r.m.membershipType]}</span>{r.m.renewalDue && <span>Renews {fmtDate(r.m.renewalDue)}</span>}</div></div>}
    footerNote={`${rows.length} of ${getDB().footballMembers.length} members · all adults (demo)`} />
}

// ================================================================== Sessions & attendance
function SessionsTab({ sessionId }: { sessionId: string | null }) {
  const sessions = useDB(d => { const t = today(); return d.sessions.filter(s => s.kind === 'football' && dateInTz(s.start) >= addDays(t, -35) && dateInTz(s.start) <= addDays(t, 28)).sort((a, b) => b.start.localeCompare(a.start)) })
  const now = new Date().toISOString()
  const defaultId = useMemo(() => (sessions.find(s => s.start <= now && s.status === 'scheduled') ?? sessions[sessions.length - 1])?.id, [sessions]) // eslint-disable-line react-hooks/exhaustive-deps
  const id = sessionId || defaultId
  const s = sessions.find(x => x.id === id)
  const [q, setQ] = useState('')
  const canMark = useDB(() => core.can('classes.checkin'))
  const roster = useDB(d => {
    if (!s) return []
    const present = new Set(d.attendance.filter(a => a.sessionId === s.id).map(a => a.contactId))
    return d.footballMembers.filter(m => m.status === 'active' || present.has(m.contactId)).map(m => ({ m, name: fullName(d.contacts.find(c => c.id === m.contactId)), present: present.has(m.contactId) })).sort((a, b) => a.name.localeCompare(b.name))
  }, [s])
  const attCount = useDB(d => Object.fromEntries(sessions.map(x => [x.id, d.attendance.filter(a => a.sessionId === x.id).length])) as Record<string, number>, [sessions])
  const shown = roster.filter(r => !q || r.name.toLowerCase().includes(q.toLowerCase()))
  const present = roster.filter(r => r.present).length
  const future = s ? dateInTz(s.start) > today() : false
  return <div className="grid g-main-l">
    {s ? <section className="panel">
      <div className="panel-h"><div className="grow"><h3>{s.title} · {fmtDate(dateInTz(s.start), { weekday: true })}</h3><div className="xs faint">{timeInTz(s.start)}–{timeInTz(s.end)} · {s.notes}</div></div>
        <div style={{ textAlign: 'right' }}><div className="strong tnum" style={{ fontSize: 20 }}>{present}<span className="faint" style={{ fontSize: 13, fontWeight: 400 }}> / {roster.length}</span></div><div className="xs faint">present</div></div></div>
      <div style={{ padding: '10px 14px 6px' }} className="col">
        <select className="select" value={s.id} onChange={e => setQuery({ session: e.target.value })} aria-label="Choose session" style={{ height: 40 }}>{sessions.map(x => <option key={x.id} value={x.id}>{fmtDate(dateInTz(x.start), { weekday: true })} · {timeInTz(x.start)}{x.status === 'cancelled' ? ' (cancelled)' : ''}</option>)}</select>
        <SearchInput value={q} onChange={setQ} placeholder="Find a player" />
        {!canMark && <div className="xs faint">View only. Marking attendance needs classes.checkin.</div>}
        {future && <div className="xs faint">This session hasn't happened yet. Attendance opens on the day.</div>}
        {s.status === 'cancelled' && <div className="xs" style={{ color: "var(--bad)" }}>This session was cancelled.</div>}
      </div>
      <div>{shown.map(r => <button key={r.m.id} className="fc-row" aria-pressed={r.present} disabled={!canMark || future || s.status === 'cancelled'} onClick={() => attempt(() => programmes.toggleFootballAttendance(s.id, r.m.contactId))}>
        <span className="fc-tog"><Icon name="check" /></span>
        <Avatar name={r.name} size="lg" />
        <span className="grow" style={{ minWidth: 0 }}><span className="strong ellipsis" style={{ display: 'block' }}>{r.name}</span><span className="xs faint">{r.m.group}{r.m.status !== 'active' ? ` · ${r.m.status}` : ''}</span></span>
        <span className="small" style={{ color: r.present ? 'var(--ok)' : 'var(--text-3)' }}>{r.present ? 'Present' : 'Absent'}</span>
      </button>)}
        {!shown.length && <Empty title="No players match" />}</div>
      <div className="panel-f xs faint">Tap a player to mark them present or absent. Only attendance is recorded; no performance data.</div>
    </section> : <Panel><Empty icon="ball" title="No sessions in range" /></Panel>}
    <Panel title="Sessions" sub="Thursday training · demo schedule" tight>
      <div style={{ maxHeight: 520, overflowY: 'auto' }}>{sessions.map(x => <button key={x.id} className="fc-ses" aria-current={x.id === id} onClick={() => setQuery({ session: x.id })}>
        <div className="row"><span className="strong grow">{fmtDate(dateInTz(x.start), { weekday: true })}</span>{x.status === 'cancelled' ? <Status value="cancelled" /> : x.end < now ? <span className="small tnum muted">{attCount[x.id] ?? 0} present</span> : <Badge tone="info">{relDay(dateInTz(x.start))}</Badge>}</div>
        <div className="xs faint">{timeInTz(x.start)}–{timeInTz(x.end)} · {x.group ?? 'All groups'} · {getDB().locations.find(l => l.id === x.locationId)?.name}</div>
      </button>)}</div>
    </Panel>
  </div>
}

// ================================================================== Registrations
function Registrations() {
  const pending = useDB(d => d.footballMembers.filter(m => m.status === 'pending').map(m => { const c = d.contacts.find(x => x.id === m.contactId); return { m, c, name: fullName(c) } }))
  const apps = useDB(d => d.applications.filter(a => a.kind === 'football' && ['new', 'under-review', 'info-requested'].includes(a.status)).map(a => ({ a, name: fullName(d.contacts.find(c => c.id === a.contactId)) })))
  const partials = useDB(d => d.partials.filter(p => p.formKey === 'football-registration' && p.status !== 'converted' && p.status !== 'dismissed').length)
  return <div className="grid g2">
    <Panel title="Pending members" sub="Registered and waiting for a coordinator to activate" tight>
      <div className="divide">{pending.map(r => <div key={r.m.id} className="list-row">
        <Avatar name={r.name} />
        <a className="grow" href={`#/football/players/${r.m.id}`} style={{ minWidth: 0 }}><div className="strong ellipsis">{r.name}</div><div className="xs faint">{r.m.group} · {TYPE_LABEL[r.m.membershipType]} · registered {relTime(r.m.joinedAt)}</div></a>
        <Btn size="xs" variant="primary" icon="check" perm="football.write" onClick={() => attempt(() => programmes.setMemberStatus(r.m.id, 'active'), `${r.name} is now an active member`)}>Approve and activate</Btn>
      </div>)}</div>
      {!pending.length && <Empty icon="checks" title="No pending members" />}
    </Panel>
    <div className="col gap16">
      <Panel title="Applications to review" sub="Decided by a person in Applications" tight>
        <div className="divide">{apps.map(r => <a key={r.a.id} href={`#/applications/${r.a.id}`} className="list-row">
          <Avatar name={r.name} /><div className="grow"><div className="strong">{r.name}</div><div className="xs faint">{r.a.ref} · submitted {relTime(r.a.submittedAt)}</div></div><Status value={r.a.status} /><Icon name="chevron" />
        </a>)}</div>
        {!apps.length && <Empty title="No applications waiting" />}
      </Panel>
      <Callout tone="info">{partials ? `${plural(partials, 'registration form')} started but not finished. ` : ''}Registration forms on the website need the approved forms integration. Nothing is accepted or declined automatically.</Callout>
    </div>
  </div>
}

// ================================================================== Equipment
function EquipmentTab() {
  const items = useDB(d => d.equipment)
  const canEdit = useDB(() => core.can('football.write'))
  const save = (e: Equipment, patch: Partial<Equipment>) => { if (!canEdit) return; programmes.updateEquipment(e.id, patch); toast(`${e.item} updated`) }
  const replace = items.filter(i => i.condition === 'replace').length, worn = items.filter(i => i.condition === 'worn').length
  return <div className="col gap12">
    <div className="row wrap small muted"><Badge tone="bad">{replace} to replace</Badge><Badge tone="warn">{worn} worn</Badge><span>{plural(items.reduce((a, i) => a + i.quantity, 0), 'item')} across {items.length} lines</span>{!canEdit && <span className="faint">View only (needs football.write)</span>}</div>
    <div className="tbl-wrap"><div className="tbl-scroll"><table className="tbl">
      <thead><tr><th>Item</th><th className="num" style={{ width: 90 }}>Quantity</th><th style={{ width: 130 }}>Condition</th><th style={{ width: 170 }}>Stored at</th><th>Notes</th></tr></thead>
      <tbody>{items.map(e => <tr key={e.id}>
        <td className="strong">{e.item}</td>
        <td className="num"><input className="input sm tnum" type="number" min={0} disabled={!canEdit} defaultValue={e.quantity} onBlur={ev => Number(ev.target.value) !== e.quantity && save(e, { quantity: Math.max(0, Number(ev.target.value)) })} style={{ width: 70, textAlign: 'right' }} aria-label={`${e.item} quantity`} /></td>
        <td><select className="select sm" disabled={!canEdit} value={e.condition} onChange={ev => save(e, { condition: ev.target.value as Equipment['condition'] })} aria-label={`${e.item} condition`}><option value="good">Good</option><option value="worn">Worn</option><option value="replace">Replace</option></select></td>
        <td><input className="input sm" disabled={!canEdit} defaultValue={e.storedAt} onBlur={ev => ev.target.value !== e.storedAt && save(e, { storedAt: ev.target.value })} aria-label={`${e.item} storage`} /></td>
        <td><input className="input sm" disabled={!canEdit} defaultValue={e.notes} placeholder="Add a note" onBlur={ev => ev.target.value !== e.notes && save(e, { notes: ev.target.value })} aria-label={`${e.item} notes`} /></td>
      </tr>)}</tbody>
    </table></div></div>
    <div className="xs faint">Changes save when you leave a field.</div>
  </div>
}

// ================================================================== Volunteers
function Volunteers() {
  const members = useDB(d => d.footballMembers.filter(m => m.status !== 'lapsed').map(m => ({ m, name: fullName(d.contacts.find(c => c.id === m.contactId)) })).sort((a, b) => a.name.localeCompare(b.name)))
  const [who, setWho] = useState('')
  const [role, setRole] = useState(ROLES[0])
  const add = () => { const r = members.find(x => x.m.id === who); if (!r) return; if (r.m.volunteerRoles.includes(role)) { toast(`${r.name} already has that role`, { tone: 'info' }); return } attempt(() => programmes.updateMember(r.m.id, { volunteerRoles: [...r.m.volunteerRoles, role] }), `${role} added for ${r.name}`) }
  const remove = (m: FootballMember, name: string, x: string) => {
    const prev = [...m.volunteerRoles]
    const ok = attempt(() => { programmes.updateMember(m.id, { volunteerRoles: prev.filter(y => y !== x) }); return true })
    if (ok) toast(`${x} removed for ${name}`, { action: { label: 'Undo', onClick: () => attempt(() => programmes.updateMember(m.id, { volunteerRoles: prev })) } })
  }
  const byRole = ROLES.map(r => ({ r, list: members.filter(x => x.m.volunteerRoles.includes(r)) }))
  return <div className="grid g-main">
    <div className="grid g2" style={{ alignContent: 'start' }}>
      {byRole.map(({ r, list }) => <Panel key={r} title={r} sub={plural(list.length, 'volunteer')} tight>
        <div className="divide">{list.map(x => <div key={x.m.id} className="list-row">
          <Avatar name={x.name} /><a className="grow ellipsis" href={`#/football/players/${x.m.id}`}>{x.name}</a>
          <Btn size="xs" variant="ghost" icon="x" title={`Remove ${r} from ${x.name}`} perm="football.write" onClick={() => remove(x.m, x.name, r)} />
        </div>)}</div>
        {!list.length && <div className="small faint" style={{ padding: '6px 14px 10px' }}>Nobody yet.</div>}
      </Panel>)}
    </div>
    <Panel title="Assign a role">
      <div className="col gap12">
        <Field label="Member"><select className="select" value={who} onChange={e => setWho(e.target.value)}><option value="">Choose a member</option>{members.map(x => <option key={x.m.id} value={x.m.id}>{x.name}</option>)}</select></Field>
        <Field label="Role"><select className="select" value={role} onChange={e => setRole(e.target.value)}>{ROLES.map(r => <option key={r}>{r}</option>)}</select></Field>
        <Btn variant="primary" perm="football.write" disabled={!who} onClick={add}>Assign role</Btn>
        <div className="xs faint">Volunteer roles are administrative. Any role that needs a check, such as first aid certification, is verified outside the CRM in production.</div>
      </div>
    </Panel>
  </div>
}

// ================================================================== Sponsorship
function Sponsorship() {
  const threads = useDB(d => d.threads.filter(t => t.category === 'partnerships').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
  return <Panel title="Sponsorship and partnership enquiries" sub="Handled in the shared inbox" tight actions={<Btn size="xs" icon="inbox" to="/inbox?category=partnerships">Open in inbox</Btn>}>
    <div className="divide">{threads.map(t => <a key={t.id} href={`#/inbox?category=partnerships&thread=${t.id}`} className="list-row">
      <Icon name="mail" />
      <div className="grow" style={{ minWidth: 0 }}><div className="strong ellipsis">{t.subject}</div><div className="xs faint ellipsis">{t.name} · {t.email} · {relTime(t.updatedAt)}</div></div>
      <Status value={t.status} /><UserAvatar id={t.assigneeId} />
    </a>)}</div>
    {!threads.length && <Empty icon="inbox" title="No sponsorship enquiries" body="New enquiries arrive in the inbox under Partnerships." />}
    <div className="xs faint" style={{ padding: '8px 14px' }}>No sponsorship agreements are recorded here. Any agreement would be reviewed and signed by the founder outside Sahra Command.</div>
  </Panel>
}

// ================================================================== Announcements
function Announcements() {
  const [draft, setDraft] = useLocalState('football.announcement', { audience: 'active', channel: 'whatsapp', title: 'Training this Thursday', body: 'Assalamu alaikum sisters. Training is on this Thursday as usual. Bring water and shin pads. Message the coordinator if you need a carpool.' })
  const set = (p: Partial<typeof draft>) => setDraft({ ...draft, ...p })
  const aud = useDB(d => {
    const ms = d.footballMembers.filter(m => draft.audience === 'active' ? m.status === 'active' : draft.audience === 'volunteers' ? m.volunteerRoles.length > 0 && m.status !== 'lapsed' : m.status === 'active' && m.group === draft.audience)
    const cs = ms.map(m => d.contacts.find(c => c.id === m.contactId)!).filter(Boolean)
    const reachable = draft.channel === 'whatsapp' ? cs.filter(c => c.consent.whatsapp).length : cs.filter(c => !c.consent.unsubscribed).length
    return { total: cs.length, reachable }
  }, [draft.audience, draft.channel])
  const copy = () => { navigator.clipboard?.writeText(`${draft.title}\n\n${draft.body}`).then(() => toast('Copied to clipboard'), () => toast('Copy is not available in this browser', { tone: 'bad' })) }
  return <div className="grid g2">
    <Panel title="Draft announcement">
      <div className="col gap12">
        <Field label="Audience"><select className="select" value={draft.audience} onChange={e => set({ audience: e.target.value })}><option value="active">All active members</option><option value="Development group">Development group</option><option value="Open group">Open group</option><option value="volunteers">Volunteers</option></select></Field>
        <Field label="Channel"><Seg value={draft.channel} onChange={v => set({ channel: v })} options={[{ id: 'whatsapp', label: 'WhatsApp' }, { id: 'email', label: 'Email' }]} label="Channel" /></Field>
        <Field label="Title"><input className="input" value={draft.title} onChange={e => set({ title: e.target.value })} /></Field>
        <Field label="Message"><textarea className="textarea" rows={6} value={draft.body} onChange={e => set({ body: e.target.value })} style={{ height: 'auto', padding: 10 }} /></Field>
        <div className="row"><span className="xs faint grow">Draft saves automatically in this browser.</span><Btn size="sm" icon="copy" onClick={copy}>Copy text</Btn></div>
      </div>
    </Panel>
    <Panel title="Preview" actions={<Badge tone="gold">Preview · not sent</Badge>}>
      <div style={{ background: draft.channel === 'whatsapp' ? 'var(--olive-soft)' : 'var(--surface-2)', borderRadius: 10, padding: 14 }}>
        <div className="xs faint mb8">{draft.channel === 'whatsapp' ? 'Soul Strikers FC community' : 'Soul Strikers FC <hello@demo.sahraandsoul.example>'}</div>
        <div style={{ background: 'var(--raised)', borderRadius: 10, padding: '10px 12px', boxShadow: 'var(--shadow-1)', maxWidth: 420 }}>
          <div className="strong">{draft.title || 'Untitled'}</div>
          <div className="small mt4" style={{ whiteSpace: 'pre-wrap' }}>{draft.body || 'Write a message to preview it.'}</div>
        </div>
      </div>
      <div className="small muted mt12">{aud.reachable} of {aud.total} people in this audience {draft.channel === 'whatsapp' ? 'joined the WhatsApp community' : 'can receive email'}.</div>
      <div className="mt12"><Callout tone="info">{draft.channel === 'whatsapp' ? 'Preview · not sent; WhatsApp needs an approved integration. Until then, copy the text and post it in the group yourself.' : 'Preview · not sent; sending email needs the approved email integration.'}</Callout></div>
    </Panel>
  </div>
}
