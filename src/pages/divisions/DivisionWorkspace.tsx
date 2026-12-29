import { useState, type ReactNode } from 'react'
import type { PageProps } from '@/shell/routes'
import type { DB, DivisionId, Task } from '@/data/types'
import { useDB } from '@/data/db'
import { navigate } from '@/lib/router'
import { analytics, finance, workspace, experiences } from '@/services'
import { PageHeader, Panel, Stat, Btn, A, Badge, Status, DivDot, Verified, Capacity, Timeline, Empty, Simulated, UserAvatar, Switch, attempt, toast, type Tone } from '@/ui/kit'
import { ContactLink } from '@/ui/records'
import { DIV_COLORS } from '@/ui/charts'
import { Icon } from '@/ui/icons'
import { addDays, byCurrency, dateInTz, fmtDate, fmtDateTime, fmtMoney, fmtNum, fmtRange, relDay, timeInTz, today, plural, cx } from '@/lib/format'
import { delta, money0, listMoney, registrationDivision, campaignDivision, recentOps, FORM_DIVISION, Styles } from '@/pages/overview/shared'

const DIV_IDS: DivisionId[] = ['soul', 'strength', 'strikers', 'academy']
const TOOL: Record<DivisionId, { to: string; label: string; icon: string }> = {
  soul: { to: '/experiences', label: 'Experiences', icon: 'compass' },
  strength: { to: '/strength', label: 'Strength tools', icon: 'dumbbell' },
  strikers: { to: '/football', label: 'Football', icon: 'ball' },
  academy: { to: '/academy', label: 'Academy', icon: 'book' },
}
const PRIORITY_TONE: Record<Task['priority'], Tone> = { urgent: 'bad', high: 'warn', medium: 'neutral', low: 'neutral' }

type Upcoming = { key: string; date: string; title: ReactNode; meta: ReactNode; right?: ReactNode; to: string }

function build(d: DB, id: DivisionId) {
  const t = today(), now = new Date().toISOString(), horizon = addDays(t, 30)
  const month = analytics.periodFor('month'), prevMonth = analytics.previous(month)
  const rev = finance.revenue(month, { division: id }, d), revPrev = finance.revenue(prevMonth, { division: id }, d)
  const regs = (p: { from: string; to: string }) => d.registrations.filter(r => r.status !== 'cancelled' && dateInTz(r.at) >= p.from && dateInTz(r.at) <= p.to && registrationDivision(d, r) === id)
  const regsNow = regs(month).length, regsPrev = regs(prevMonth).length
  const pending = d.applications.filter(a => a.division === id && ['new', 'under-review', 'info-requested'].includes(a.status))
  const out = finance.outstandingTotal(d).list.filter(o => o.invoice.division === id)
  const outBy = byCurrency(out.map(o => ({ amount: o.balance, currency: o.invoice.currency })))

  // Members appropriate to the division
  const members: { label: string; value: number; hint?: string; to: string }[] = []
  if (id === 'soul') {
    const upcomingIds = d.experiences.filter(e => e.division === 'soul' && e.status === 'published' && e.endDate >= t).map(e => e.id)
    members.push({ label: 'Confirmed participants', value: d.participants.filter(p => upcomingIds.includes(p.experienceId) && p.status === 'confirmed').length, hint: 'Upcoming experiences', to: '/experiences?division=soul' })
  }
  if (id === 'strength') {
    members.push({ label: 'Active coaching clients', value: d.coachingClients.filter(c => c.stage === 'active').length, to: '/strength?tab=coaching' })
    members.push({ label: 'Active class passes', value: d.passes.filter(x => x.status === 'active' && (!x.expiresAt || x.expiresAt > now)).length, hint: 'Fajr Move Club', to: '/strength?tab=passes' })
  }
  if (id === 'strikers') members.push({ label: 'Active members', value: d.footballMembers.filter(m => m.status === 'active').length, hint: `${d.footballMembers.filter(m => m.status === 'pending').length} pending`, to: '/football' })
  if (id === 'academy') members.push({ label: 'People with resource access', value: new Set(d.entitlements.filter(e => !e.revokedAt).map(e => e.contactId)).size, hint: `${d.orders.filter(o => analytics.inP(o.at, month)).length} orders this month`, to: '/academy?tab=orders' })

  // Upcoming activities, next 30 days
  const exps = d.experiences.filter(e => e.division === id && e.status === 'published' && e.endDate >= t && e.startDate <= horizon)
  const sessions = d.sessions.filter(s => s.division === id && s.status === 'scheduled' && s.start >= now && dateInTz(s.start) <= horizon).sort((a, b) => a.start.localeCompare(b.start))
  const upcoming: Upcoming[] = [
    ...exps.map(e => { const taken = experiences.fill(e, d).taken; return { key: e.id, date: e.startDate, title: e.title, meta: <>{fmtRange(e.startDate, e.endDate)} · {e.destination} <Verified v={e.verification} compact /></>, right: <span style={{ width: 110, display: 'block' }}><Capacity taken={taken} capacity={e.capacity} /></span>, to: `/experiences/${e.id}` } }),
    ...sessions.slice(0, 12).map(s => { const loc = d.locations.find(l => l.id === s.locationId); const n = d.registrations.filter(r => r.sessionId === s.id && r.status === 'registered').length; return { key: s.id, date: dateInTz(s.start), title: s.title, meta: <>{relDay(dateInTz(s.start))}, {timeInTz(s.start)}{loc ? ` · ${loc.name}` : ''} {s.verified ? <span className="verified"><Icon name="checkCircle" />Verified</span> : <span className="unverified"><Icon name="info" />Demo</span>}</>, right: <span className="xs faint tnum">{n}/{s.capacity}</span>, to: s.kind === 'fajr' ? `/strength/checkin/${s.id}` : `/calendar?session=${s.id}` } }),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 10)

  // Customers and registrations
  const customers = [
    ...d.registrations.filter(r => registrationDivision(d, r) === id).map(r => { const s = d.sessions.find(x => x.id === r.sessionId), e = d.experiences.find(x => x.id === r.experienceId); return { key: r.id, at: r.at, contactId: r.contactId, what: e?.title ?? s?.title ?? 'Registration', status: r.status as string, to: e ? `/experiences/${e.id}` : '/calendar' } }),
    ...(id === 'academy' ? d.orders.map(o => ({ key: o.id, at: o.at, contactId: o.contactId, what: `Order ${o.number} · ${fmtMoney(o.total)}`, status: o.status as string, to: `/academy?tab=orders&order=${o.id}` })) : []),
    ...(id === 'strikers' ? d.footballMembers.map(m => ({ key: m.id, at: m.joinedAt, contactId: m.contactId, what: `${m.membershipType.charAt(0).toUpperCase() + m.membershipType.slice(1)} membership · ${m.group}`, status: m.status as string, to: `/football/players/${m.id}` })) : []),
    ...(id === 'soul' ? d.participants.filter(p => d.experiences.find(e => e.id === p.experienceId)?.division === 'soul').map(p => ({ key: p.id, at: p.joinedAt, contactId: p.contactId, what: `Participant · ${d.experiences.find(e => e.id === p.experienceId)?.title ?? ''}`, status: p.status as string, to: `/experiences/${p.experienceId}` })) : []),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)

  const payments = d.payments.filter(p => p.division === id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7)
  const tasks = d.tasks.filter(k => k.division === id)
  const contacts = d.contacts.filter(c => c.status === 'active' && c.divisions.includes(id)).sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt))
  const campaigns = d.campaigns.filter(c => c.division === id && c.status !== 'completed').sort((a, b) => a.start.localeCompare(b.start))
  const posts = d.socialPosts.filter(p => p.division === id && p.status !== 'published').sort((a, b) => (a.scheduledFor ?? '9').localeCompare(b.scheduledFor ?? '9')).slice(0, 5)
  const emails = d.emailCampaigns.filter(e => campaignDivision(d, e.campaignId) === id)
  const partials = d.partials.filter(p => p.status === 'abandoned' && FORM_DIVISION[p.formKey] === id).length
  const sessionsCount = sessions.length
  const manager = d.users.find(u => u.id === d.settings.divisions[id]?.managerId)
  return { month, rev, revPrev, regsNow, regsPrev, pending, out, outBy, members, upcoming, sessionsCount, exps, customers, payments, tasks, contacts, campaigns, posts, emails, partials, manager, ops: recentOps(d, id, 10), users: d.users }
}

export default function DivisionWorkspace({ params }: PageProps) {
  const id = params[0] as DivisionId
  const dv = useDB(d => d.divisions.find(x => x.id === id), [id])
  if (!dv || !DIV_IDS.includes(id)) return <>
    <PageHeader title="Division not found" crumbs={[{ label: 'Overview', to: '/overview' }]} />
    <Empty icon="compass" title="There is no division with that address" body="Choose one of the four divisions." action={<div className="row gap8 wrap" style={{ justifyContent: 'center' }}>{DIV_IDS.map(x => <Btn key={x} size="sm" to={`/divisions/${x}`}>{x}</Btn>)}</div>} />
  </>
  return <Workspace id={id} />
}

function Workspace({ id }: { id: DivisionId }) {
  const dv = useDB(d => d.divisions.find(x => x.id === id)!, [id])
  const all = useDB(d => d.divisions)
  const w = useDB(d => build(d, id), [id])
  const [showDone, setShowDone] = useState(false)
  const tool = TOOL[id]
  const t = today()

  const openTasks = w.tasks.filter(k => k.status !== 'done').sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
  const doneTasks = w.tasks.filter(k => k.status === 'done').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')).slice(0, 5)
  const toggleTask = (k: Task) => {
    const next = k.status === 'done' ? 'todo' : 'done', prevStatus = k.status
    const ok = attempt(() => { workspace.setTaskStatus(k.id, next); return true })
    if (ok) toast(next === 'done' ? `Marked done: ${k.title}` : `Reopened: ${k.title}`, { action: { label: 'Undo', onClick: () => attempt(() => workspace.setTaskStatus(k.id, prevStatus)) } })
  }

  const quick: { label: string; icon: string; to: string; perm?: 'experiences.write' | 'tasks.write' | 'classes.checkin' }[] = [
    ...(id === 'soul' ? [{ label: 'New retreat', icon: 'plus', to: '/experiences?new=retreat', perm: 'experiences.write' as const }, { label: 'Review applications', icon: 'file', to: '/applications?division=soul' }] : []),
    ...(id === 'strength' ? [{ label: 'Open class check-in', icon: 'checks', to: '/strength/checkin', perm: 'classes.checkin' as const }, { label: 'Coaching clients', icon: 'people', to: '/strength?tab=coaching' }] : []),
    ...(id === 'strikers' ? [{ label: 'Members and sessions', icon: 'ball', to: '/football' }, { label: 'Registrations', icon: 'file', to: '/applications?division=strikers' }] : []),
    ...(id === 'academy' ? [{ label: 'Resources and orders', icon: 'book', to: '/academy' }, { label: 'Interest forms', icon: 'file', to: '/applications?division=academy' }] : []),
    { label: 'New task', icon: 'plus', to: `/operations?new=1&division=${id}`, perm: 'tasks.write' },
    { label: 'Contacts', icon: 'people', to: `/community?division=${id}` },
    { label: 'Payments', icon: 'coins', to: `/finance?tab=payments&div=${id}` },
  ]

  return <>
    <Styles />
    <PageHeader title={dv.name}
      crumbs={[{ label: 'Overview', to: '/overview' }, { label: 'Divisions' }, { label: dv.short }]}
      sub={dv.description}
      meta={<>
        <span className="row gap4 small muted"><Icon name="instagram" size={13} />{dv.handle}</span>
        {dv.confirmed ? <Badge tone="ok" plain title="The founder has confirmed these offerings">Confirmed offerings</Badge> : <Badge tone="warn" plain title="Offerings in this division are placeholders until the founder confirms them">Unconfirmed offerings · demo placeholders</Badge>}
        {w.manager && <span className="row gap4 small muted"><UserAvatar id={w.manager.id} />Managed by {w.manager.name}</span>}
      </>}
      actions={<>
        <div className="seg" role="group" aria-label="Switch division">{all.map(x => <button key={x.id} aria-pressed={x.id === id} onClick={() => navigate(`/divisions/${x.id}`)}><span className="row gap4"><DivDot id={x.id} />{x.short}</span></button>)}</div>
        <Btn size="sm" variant="primary" icon={tool.icon} to={tool.to}>{tool.label}</Btn>
      </>} />

    <div className="stats">
      <Stat label="Revenue this month" tone={id} value={money0(w.rev.reporting)} delta={delta(w.rev.reporting.amount, w.revPrev.reporting.amount, 'vs last month')} hint={<>{delta(w.rev.reporting.amount, w.revPrev.reporting.amount) ? ' · ' : ''}at demo rates{w.rev.byCurrency.length > 1 ? ` · ${listMoney(w.rev.byCurrency)}` : ''}</>} to={`/finance?tab=payments&period=month&div=${id}`} />
      <Stat label="Registrations this month" value={fmtNum(w.regsNow)} delta={delta(w.regsNow, w.regsPrev, 'vs last month')} hint={delta(w.regsNow, w.regsPrev) ? undefined : `${w.regsPrev} last month`} />
      {w.members.map(m => <Stat key={m.label} label={m.label} value={fmtNum(m.value)} hint={m.hint} to={m.to} />)}
      <Stat label="Pending applications" value={fmtNum(w.pending.length)} hint={w.partials ? `${w.partials} unfinished forms` : undefined} to={`/applications?status=pending&division=${id}`} />
      <Stat label="Outstanding" value={w.outBy.length ? <span style={{ fontSize: w.outBy.length > 1 ? 15 : undefined }}>{listMoney(w.outBy)}</span> : money0({ amount: 0, currency: 'USD' })} hint={`${w.out.filter(o => o.status === 'overdue').length} overdue`} to={`/finance?tab=outstanding&div=${id}`} />
    </div>

    <div className="grid g-main mt16">
      <div className="col gap16" style={{ minWidth: 0 }}>
        <Panel title="Upcoming activities" sub={`Next 30 days · ${plural(w.exps.length, 'experience')} and ${plural(w.sessionsCount, 'session')}`} tight actions={<Btn size="xs" variant="ghost" to="/calendar">Calendar</Btn>}>
          {!w.upcoming.length ? <Empty icon="calendar" title="Nothing scheduled in the next 30 days" /> :
            <div className="divide">{w.upcoming.map(u => <A key={u.key} to={u.to} className="list-row">
              <span className="tnum xs faint" style={{ width: 46, flex: 'none' }}>{fmtDate(u.date, { year: false })}</span>
              <span className="grow" style={{ minWidth: 0 }}><span className="strong ellipsis" style={{ display: 'block' }}>{u.title}</span><span className="xs faint row gap4 wrap">{u.meta}</span></span>
              {u.right}
            </A>)}</div>}
          {w.sessionsCount > 12 && <div className="panel-f xs faint">Showing the next sessions. {w.sessionsCount} sessions are scheduled in the next 30 days.</div>}
        </Panel>

        <Panel title="Assigned tasks" sub={`${openTasks.length} open${openTasks.filter(k => k.dueDate && k.dueDate < t).length ? ` · ${openTasks.filter(k => k.dueDate && k.dueDate < t).length} overdue` : ''}`} tight
          actions={<><Switch checked={showDone} onChange={setShowDone} label={<span className="xs">Show done</span>} /><Btn size="xs" icon="plus" perm="tasks.write" to={`/operations?new=1&division=${id}`}>New task</Btn></>}>
          {!openTasks.length && !showDone ? <Empty icon="checks" title="No open tasks" body="Everything for this division is done." /> :
            <div className="divide">{[...openTasks, ...(showDone ? doneTasks : [])].map(k => {
              const late = k.status !== 'done' && !!k.dueDate && k.dueDate < t
              return <div key={k.id} className="list-row">
                <input type="checkbox" checked={k.status === 'done'} onChange={() => toggleTask(k)} aria-label={k.status === 'done' ? `Reopen ${k.title}` : `Mark ${k.title} done`} style={{ width: 16, height: 16, flex: 'none', cursor: 'pointer' }} />
                <A to={`/operations?task=${k.id}`} className="grow" ><span className={cx('ellipsis', k.status === 'done' ? 'faint' : 'strong')} style={{ display: 'block', textDecoration: k.status === 'done' ? 'line-through' : undefined }}>{k.title}</span>
                  <span className="xs faint row gap8">{k.status === 'blocked' && <Status value="blocked" />}{k.priority !== 'medium' && k.priority !== 'low' && <Badge tone={PRIORITY_TONE[k.priority]} plain>{k.priority}</Badge>}{k.source === 'automation' && <span>From automation</span>}{k.subtasks.length > 0 && <span>{k.subtasks.filter(s => s.done).length}/{k.subtasks.length} subtasks</span>}</span></A>
                {k.dueDate && <span className={cx('xs tnum', late ? 'down' : 'faint')} style={{ whiteSpace: 'nowrap' }}>{relDay(k.dueDate)}</span>}
                <UserAvatar id={k.assigneeId} />
              </div>
            })}</div>}
        </Panel>

        <div className="grid g2">
          <Panel title={id === 'academy' ? 'Customers and registrations' : id === 'soul' ? 'Participants and registrations' : id === 'strikers' ? 'Members and registrations' : 'Registrations'} sub="Most recent first" tight>
            {!w.customers.length ? <div className="panel-b faint small">No registrations yet.</div> :
              <div className="divide">{w.customers.map(c => <div key={c.key} className="list-row">
                <span className="grow" style={{ minWidth: 0 }}><ContactLink id={c.contactId} sub={c.what} /></span>
                <span className="col" style={{ gap: 2, alignItems: 'flex-end' }}><Status value={c.status} /><span className="xs faint">{relDay(dateInTz(c.at))}</span></span>
              </div>)}</div>}
          </Panel>

          <Panel title="Revenue and payments" sub={<>This month: {listMoney(w.rev.byCurrency)}</>} tight actions={<Simulated />}>
            {!w.payments.length ? <div className="panel-b faint small">No payments recorded.</div> :
              <div className="divide">{w.payments.map(p => <A key={p.id} to={`/finance?tab=payments&payment=${p.id}`} className="list-row">
                <span className="grow" style={{ minWidth: 0 }}><span className="strong ellipsis" style={{ display: 'block' }}>{p.description}</span><span className="xs faint">{fmtDateTime(p.at)} · {p.method.replace('-', ' ')}</span></span>
                <span className="col" style={{ gap: 2, alignItems: 'flex-end' }}><span className="tnum strong">{fmtMoney(p.amount)}</span>{p.status !== 'succeeded' && <Status value={p.status} />}</span>
              </A>)}</div>}
            <div className="panel-f xs faint">Demonstration payments only. No real money moved.</div>
          </Panel>
        </div>

        <Panel title="Marketing activity" sub="Campaigns, emails and social posts for this division. Nothing is sent or published from the demo." tight actions={<Btn size="xs" variant="ghost" to="/marketing">Marketing</Btn>}>
          {!w.campaigns.length && !w.posts.length ? <div className="panel-b faint small">No marketing activity planned.</div> : <div className="divide">
            {w.campaigns.map(c => <A key={c.id} to={`/marketing?campaign=${c.id}`} className="list-row">
              <Icon name="megaphone" size={14} className="faint" />
              <span className="grow" style={{ minWidth: 0 }}><span className="strong ellipsis" style={{ display: 'block' }}>{c.name}</span><span className="xs faint">{fmtRange(c.start, c.end)} · {c.channels.join(', ')} · {w.emails.filter(e => e.campaignId === c.id).length} emails</span></span>
              <Status value={c.status} />
            </A>)}
            {w.posts.map(p => <A key={p.id} to={`/marketing?tab=social&post=${p.id}`} className="list-row">
              <Icon name="instagram" size={14} className="faint" />
              <span className="grow" style={{ minWidth: 0 }}><span className="ellipsis" style={{ display: 'block' }}>{p.caption}</span><span className="xs faint">{p.account} · {p.format}{p.scheduledFor ? ` · ${fmtDateTime(p.scheduledFor)}` : ''}</span></span>
              <Status value={p.status} />
            </A>)}
          </div>}
        </Panel>
      </div>

      <div className="col gap16" style={{ minWidth: 0 }}>
        <Panel title="Quick actions">
          <div className="col" style={{ gap: 6 }}>{quick.map(q => <Btn key={q.label} block icon={q.icon} perm={q.perm} to={q.to} style={{ justifyContent: 'flex-start' }}>{q.label}</Btn>)}</div>
        </Panel>

        <Panel title="Contacts" sub="Most recently active" tight actions={<Btn size="xs" variant="ghost" to={`/community?division=${id}`}>All {fmtNum(w.contacts.length)}</Btn>}>
          {!w.contacts.length ? <div className="panel-b faint small">No contacts yet.</div> :
            <div className="divide">{w.contacts.slice(0, 8).map(c => <div key={c.id} className="list-row">
              <span className="grow" style={{ minWidth: 0 }}><ContactLink id={c.id} sub={`${c.city}, ${c.region}`} /></span>
              <span className="xs faint" style={{ whiteSpace: 'nowrap' }}>{relDay(dateInTz(c.lastActivityAt))}</span>
            </div>)}</div>}
        </Panel>

        <Panel title="Recent activity" actions={<Btn size="xs" variant="ghost" to="/overview">Overview</Btn>}>
          <Timeline items={w.ops.map(o => ({ at: o.at, label: o.label, to: o.href, color: DIV_COLORS[id], meta: <span> · {w.users.find(u => u.id === o.who)?.name ?? 'Sahra Command'}</span> }))} empty="No recent activity in this division." />
        </Panel>

        {!dv.confirmed && <div className="callout warn"><Icon name="info" /><div className="grow small">{dv.name} offerings, prices and schedules are demonstration placeholders until the founder confirms them.</div></div>}
      </div>
    </div>

    <div className="ov-foot"><Icon name="info" size={13} />All figures are fictional demonstration data. Payments are simulated.</div>
  </>
}
