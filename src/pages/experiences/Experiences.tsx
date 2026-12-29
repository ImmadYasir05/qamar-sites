// Experiences: retreats, events and Academy experiences in one list, with upcoming retreat cards and a month timeline.
import type { PageProps } from '@/shell/routes'
import type { DivisionId, Experience, ExperienceType } from '@/data/types'
import { useDB } from '@/data/db'
import { experiences } from '@/services'
import { useScope, inScope } from '@/shell/division'
import { PageHeader, Btn, Tabs, Seg, SearchInput, DataTable, Status, Verified, Capacity, DivTag, UserAvatar, MoreMenu, Badge, Empty, type Column } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { navigate, setQuery } from '@/lib/router'
import { fmtRange, monthName, parseDate, cx } from '@/lib/format'
import { NewExperienceWizard } from './NewExperienceWizard'
import { TYPE_LABEL, XPStyles, tzAbbr, isIntl, daysUntil, PHASE_LABEL, duplicate, cancelExperience, previewPublic, clock } from './shared'

type TabId = 'upcoming' | 'drafts' | 'published' | 'completed' | 'closed'
const TABS: { id: TabId; label: string; test: (e: Experience) => boolean }[] = [
  { id: 'upcoming', label: 'Upcoming', test: e => ['upcoming', 'in-progress'].includes(experiences.phase(e)) },
  { id: 'drafts', label: 'Drafts', test: e => e.status === 'draft' },
  { id: 'published', label: 'Published', test: e => e.status === 'published' },
  { id: 'completed', label: 'Completed', test: e => experiences.phase(e) === 'completed' },
  { id: 'closed', label: 'Archived & cancelled', test: e => e.status === 'archived' || e.status === 'cancelled' },
]
interface Row { e: Experience; phase: ReturnType<typeof experiences.phase>; taken: number; cap: number; pending: number; waitlist: number; lead: string; full: boolean }

export default function ExperiencesPage({ query }: PageProps) {
  const { scope } = useScope()
  const tab = (query.get('tab') as TabId) || 'upcoming'
  const type = (query.get('type') as ExperienceType | null) ?? 'all'
  const q = query.get('q') ?? ''
  const view = query.get('view') === 'timeline' ? 'timeline' : 'table'
  const division = (query.get('division') as DivisionId | null) ?? 'all'
  const creating = query.get('new') as 'retreat' | 'event' | 'academy' | null

  const all: Row[] = useDB(d => d.experiences.filter(e => inScope(scope, e.division)).map(e => {
    const f = experiences.fill(e, d)
    return { e, phase: experiences.phase(e), taken: f.taken, cap: f.capacity, pending: f.pending, waitlist: f.waitlist, full: f.full, lead: d.users.find(u => u.id === e.leadId)?.name ?? 'Unassigned' }
  }), [scope])
  const base = all.filter(r => (type === 'all' || r.e.type === type) && (division === 'all' || r.e.division === division) && (!q || `${r.e.title} ${r.e.destination} ${r.e.category}`.toLowerCase().includes(q.toLowerCase())))
  const current = TABS.find(t => t.id === tab) ?? TABS[0]
  const rows = base.filter(r => current.test(r.e)).sort((a, b) => current.id === 'completed' || current.id === 'closed' ? b.e.startDate.localeCompare(a.e.startDate) : a.e.startDate.localeCompare(b.e.startDate))
  const cards = current.id === 'upcoming' && type !== 'event' && !q ? rows.filter(r => r.e.type !== 'event' && r.e.status === 'published').slice(0, 4) : []
  const filtered = !!q || type !== 'all' || division !== 'all'

  const columns: Column<Row>[] = [
    { key: 'title', header: 'Experience', sort: r => r.e.title, render: r => <div style={{ minWidth: 0 }}>
      <div className="row gap8"><span className="strong ellipsis">{r.e.title}</span><Verified v={r.e.verification} compact /></div>
      <div className="xs faint row gap8"><DivTag id={r.e.division} short />{r.e.seriesId && <span>· series</span>}</div>
    </div> },
    { key: 'type', header: 'Type', sort: r => r.e.type, render: r => <div><div>{TYPE_LABEL[r.e.type]}</div><div className="xs faint ellipsis">{r.e.category}</div></div> },
    { key: 'dest', header: 'Destination', sort: r => r.e.destination, render: r => <span className="ellipsis" style={{ display: 'block', maxWidth: 200 }}>{r.e.destination}</span> },
    { key: 'dates', header: 'Dates', sort: r => r.e.startDate, render: r => <div><div className="tnum">{fmtRange(r.e.startDate, r.e.endDate)}</div><div className="xs faint">{isIntl(r.e) ? <>Local time {tzAbbr(r.e.timezone, r.e.startDate)} · {r.e.timezone}</> : r.e.startTime ? `${clock(r.e.startTime)} ET` : daysUntil(r.e)}</div></div> },
    { key: 'status', header: 'Status', sort: r => r.e.status, render: r => <div className="col gap4" style={{ alignItems: 'flex-start' }}><Status value={r.e.status} />{r.phase === 'in-progress' && <span className="xs faint">In progress</span>}{r.e.publicStatusLabel && <span className="xs faint">Public: {r.e.publicStatusLabel}</span>}</div> },
    { key: 'cap', header: 'Capacity', sort: r => r.taken / Math.max(1, r.cap), width: 150, render: r => <Capacity taken={r.taken} capacity={r.cap} /> },
    { key: 'pending', header: 'To review', num: true, sort: r => r.pending, render: r => r.e.applicationRequired ? (r.pending ? <Badge tone="warn">{r.pending}</Badge> : <span className="faint">0</span>) : r.waitlist ? <span className="xs faint">{r.waitlist} waitlist</span> : <span className="faint">—</span> },
    { key: 'lead', header: 'Lead', sort: r => r.lead, render: r => <span className="row gap8"><UserAvatar id={r.e.leadId} /><span className="small ellipsis">{r.lead.split(' ')[0]}</span></span> },
    { key: 'menu', header: '', width: 40, render: r => <span onClick={ev => ev.stopPropagation()}><RowMenu e={r.e} /></span> },
  ]

  const counts = Object.fromEntries(TABS.map(t => [t.id, base.filter(r => t.test(r.e)).length])) as Record<TabId, number>
  return <>
    <XPStyles />
    <PageHeader title="Experiences" sub="Retreats, community events and Academy experiences. One record drives listings, detail pages and calendars."
      actions={<>
        <Btn icon="plus" perm="experiences.write" onClick={() => setQuery({ new: 'event' })}>New event</Btn>
        <Btn icon="plus" variant="primary" perm="experiences.write" onClick={() => setQuery({ new: 'retreat' })}>New retreat</Btn>
      </>} />

    <Tabs tabs={TABS.map(t => ({ id: t.id, label: t.label, count: counts[t.id] }))} value={current.id} onChange={v => setQuery({ tab: v === 'upcoming' ? undefined : v })} />

    <div className="filters">
      <SearchInput value={q} onChange={v => setQuery({ q: v })} placeholder="Search title, destination or category" className="grow" />
      <Seg label="Type" value={type} onChange={v => setQuery({ type: v === 'all' ? undefined : v })} options={[{ id: 'all', label: 'All' }, { id: 'retreat', label: 'Retreats' }, { id: 'event', label: 'Events' }, { id: 'academy', label: 'Academy' }]} />
      {scope === 'all' ? <select className="select sm" style={{ width: 170 }} aria-label="Division" value={division} onChange={e => setQuery({ division: e.target.value === 'all' ? undefined : e.target.value })}>
        <option value="all">All divisions</option><option value="soul">Sahra &amp; Soul</option><option value="strength">Sahra &amp; Strength</option><option value="strikers">Soul Strikers FC</option><option value="academy">Sahra Academy</option>
      </select> : <span className="chip"><DivTag id={scope} /> only</span>}
      <Seg label="View" value={view} onChange={v => setQuery({ view: v === 'table' ? undefined : v })} options={[{ id: 'table', label: 'Table', icon: 'list' }, { id: 'timeline', label: 'Timeline', icon: 'calendar' }]} />
    </div>

    {cards.length > 0 && <div className="mb16">
      <div className="xp-section">Upcoming retreats</div>
      <div className="xp-cards">{cards.map(r => <RetreatCard key={r.e.id} r={r} />)}</div>
    </div>}

    {view === 'table'
      ? <DataTable rows={rows} rowKey={r => r.e.id} columns={columns} onRowClick={r => navigate(`/experiences/${r.e.id}`)}
        empty={<Empty icon="compass" title={`No ${current.label.toLowerCase()} experiences`} body={filtered ? 'Try clearing the search or filters.' : 'Create a retreat or event to get started.'} action={filtered ? <Btn size="sm" onClick={() => setQuery({ q: undefined, type: undefined, division: undefined })}>Clear filters</Btn> : undefined} />}
        mobileCard={r => <div>
          <div className="row between gap8"><span className="strong">{r.e.title}</span><Status value={r.e.status} /></div>
          <div className="kv"><span>{TYPE_LABEL[r.e.type]}</span><span>{fmtRange(r.e.startDate, r.e.endDate)}</span><span>{r.e.destination}</span>{isIntl(r.e) && <span>{tzAbbr(r.e.timezone, r.e.startDate)}</span>}</div>
          <div className="row gap12 mt8"><div className="grow"><Capacity taken={r.taken} capacity={r.cap} compact /></div><span className="xs faint tnum">{r.taken}/{r.cap}</span>{r.pending > 0 && <Badge tone="warn">{r.pending} to review</Badge>}</div>
        </div>}
        footerNote={`${rows.length} ${rows.length === 1 ? 'experience' : 'experiences'}${scope !== 'all' ? ' in this division' : ''}`} />
      : <Timeline rows={rows} />}

    {creating && <NewExperienceWizard type={creating === 'event' ? 'event' : creating === 'academy' ? 'academy' : 'retreat'} onClose={() => setQuery({ new: undefined })} />}
  </>
}

function RowMenu({ e }: { e: Experience }) {
  const p = experiences.phase(e)
  return <MoreMenu items={[
    { label: 'Open', icon: 'chevron', to: `/experiences/${e.id}` },
    { label: 'Preview public page', icon: 'ext', onClick: () => previewPublic(e) },
    { label: 'Duplicate', icon: 'copy', perm: 'experiences.write', onClick: () => duplicate(e) },
    { sep: true },
    { label: 'Cancel experience', icon: 'x', danger: true, perm: 'experiences.write', disabled: e.status === 'cancelled' || p === 'completed', onClick: () => cancelExperience(e) },
  ]} />
}

function RetreatCard({ r }: { r: Row }) {
  const e = r.e
  return <button type="button" className="xp-card" onClick={() => navigate(`/experiences/${e.id}`)}>
    <div className={cx('thumb', `t-${e.tone || e.division}`)}><span>{e.destination}</span></div>
    <div className="xp-card-b">
      <div><div className="strong" style={{ lineHeight: 1.3 }}>{e.title}</div>
        <div className="row gap8 mt4 xs"><Verified v={e.verification} compact /><span className="faint">{e.category}</span></div></div>
      <div className="small muted"><Icon name="calendar" size={13} style={{ verticalAlign: -2, marginRight: 5 }} />{fmtRange(e.startDate, e.endDate)} <span className="faint">· {daysUntil(e)}</span></div>
      {isIntl(e) && <div className="xs faint"><Icon name="clock" size={12} style={{ verticalAlign: -2, marginRight: 5 }} />Local time {e.timezone} ({tzAbbr(e.timezone, e.startDate)})</div>}
      <Capacity taken={r.taken} capacity={r.cap} />
      <div className="row gap8 xs" style={{ marginTop: 'auto' }}>
        {r.pending > 0 ? <Badge tone="warn">{r.pending} application{r.pending === 1 ? '' : 's'} to review</Badge> : <span className="faint">No applications waiting</span>}
        {r.waitlist > 0 && <span className="faint">· {r.waitlist} waitlisted</span>}
        <span className="end"><UserAvatar id={e.leadId} /></span>
      </div>
    </div>
  </button>
}

function Timeline({ rows }: { rows: Row[] }) {
  if (!rows.length) return <div className="panel"><Empty icon="calendar" title="Nothing in this view" body="Try another tab or clear the filters." /></div>
  const groups: { key: string; label: string; rows: Row[] }[] = []
  for (const r of rows) {
    const key = r.e.startDate.slice(0, 7)
    let g = groups.find(x => x.key === key)
    if (!g) { const dt = parseDate(r.e.startDate); g = { key, label: `${monthName(dt.getUTCMonth(), true)} ${dt.getUTCFullYear()}`, rows: [] }; groups.push(g) }
    g.rows.push(r)
  }
  return <div className="col gap16">{groups.map(g => <section key={g.key} className="panel">
    <div className="panel-h"><h3>{g.label}</h3><span className="xs faint">{g.rows.length} {g.rows.length === 1 ? 'experience' : 'experiences'}</span></div>
    <div className="divide">{g.rows.map(r => { const dt = parseDate(r.e.startDate); return <button key={r.e.id} type="button" className="list-row" onClick={() => navigate(`/experiences/${r.e.id}`)}>
      <div style={{ width: 44, textAlign: 'center', flex: 'none' }}><div className="xs faint">{monthName(dt.getUTCMonth())}</div><div className="strong tnum" style={{ fontSize: 17, lineHeight: 1.1 }}>{dt.getUTCDate()}</div></div>
      <i style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, background: `var(--div-${r.e.division})`, flex: 'none' }} />
      <div className="grow"><div className="row gap8"><span className="strong ellipsis">{r.e.title}</span><Verified v={r.e.verification} compact /></div>
        <div className="xs faint ellipsis">{TYPE_LABEL[r.e.type]} · {r.e.destination} · {fmtRange(r.e.startDate, r.e.endDate)}{isIntl(r.e) ? ` · ${tzAbbr(r.e.timezone, r.e.startDate)}` : ''}</div></div>
      <div className="hide-m" style={{ width: 130 }}><Capacity taken={r.taken} capacity={r.cap} compact /></div>
      <Status value={r.e.status} label={r.phase === 'in-progress' ? PHASE_LABEL['in-progress'] : undefined} />
    </button> })}</div>
  </section>)}</div>
}
