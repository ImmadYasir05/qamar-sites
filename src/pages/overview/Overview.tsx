import { useState, type ReactNode } from 'react'
import type { PageProps } from '@/shell/routes'
import type { DB, DivisionId } from '@/data/types'
import { useDB } from '@/data/db'
import { useScope } from '@/shell/division'
import { navigate } from '@/lib/router'
import { analytics, finance, experiences } from '@/services'
import { PageHeader, Panel, Stat, Btn, A, Badge, Status, DivTag, DivDot, Verified, Capacity, Timeline, Empty, Modal, Switch, useLocalState } from '@/ui/kit'
import { BarChart, LineChart, Legend, HBars, Funnel, DIV_COLORS } from '@/ui/charts'
import { Icon } from '@/ui/icons'
import { addDays, byCurrency, fmtDate, fmtMoney, fmtNum, fmtRange, fullName, relDay, today, dateInTz, sumConverted, plural, cx, monthName } from '@/lib/format'
import { usePeriodQuery, PeriodControl, bucketFor, bucketLabel, bucketSpan, delta, money0, rcFmt, listMoney, FORM_DIVISION, FORM_LABEL, registrationDivision, campaignDivision, recentOps, contactGrowth, Styles, DIV_IDS, keyOf } from './shared'

type Scope = 'all' | DivisionId
const whenText = (d: string, prefix?: string) => { const r = relDay(d); return prefix ? prefix + (/^(Today|Tomorrow|Yesterday|In )/.test(r) ? r.charAt(0).toLowerCase() + r.slice(1) : r) : r }
type QItem = { id: string; group: 'decide' | 'money' | 'approve' | 'tasks' | 'system'; icon: string; tone: 'bad' | 'warn' | 'info' | 'gold' | ''; title: ReactNode; meta: ReactNode; division?: DivisionId; when?: string; whenPrefix?: string; late?: boolean; to: string; sort: string }

const GROUP_LABEL: Record<QItem['group'], string> = { decide: 'Decisions', money: 'Money', approve: 'Approvals', tasks: 'Tasks', system: 'System' }

function needsYou(d: DB, scope: Scope): QItem[] {
  const t = today(), dv = (x?: DivisionId) => scope === 'all' || x === scope
  const contact = (id: string) => fullName(d.contacts.find(c => c.id === id))
  const out: QItem[] = []
  for (const a of d.applications.filter(a => dv(a.division) && ['new', 'under-review', 'info-requested'].includes(a.status))) {
    const exp = d.experiences.find(e => e.id === a.experienceId)
    const late = !!a.followUpDue && a.followUpDue < t
    out.push({ id: a.id, group: 'decide', icon: 'file', tone: late ? 'bad' : a.priority === 'high' ? 'warn' : 'info', title: <>Decide on {contact(a.contactId)}'s application</>, meta: <>{a.ref} · {exp?.title ?? `${a.kind} application`}{a.priority === 'high' ? ' · High priority' : ''}</>, division: a.division, when: a.followUpDue, whenPrefix: 'Follow up ', late, to: `/applications/${a.id}`, sort: (a.followUpDue ?? '9999') + (a.priority === 'high' ? '0' : '1') })
  }
  for (const o of finance.outstandingTotal(d).overdue.filter(o => dv(o.invoice.division))) {
    out.push({ id: o.invoice.id, group: 'money', icon: 'coins', tone: 'bad', title: <>Overdue balance: {contact(o.contactId)}</>, meta: <>{o.invoice.number} · {fmtMoney({ amount: o.balance, currency: o.invoice.currency })} outstanding</>, division: o.invoice.division, when: o.nextDue, whenPrefix: 'Due ', late: true, to: `/finance?tab=invoices&invoice=${o.invoice.id}`, sort: o.nextDue ?? '' })
  }
  for (const e of d.emailCampaigns.filter(e => e.status === 'ready-for-review')) {
    const div = campaignDivision(d, e.campaignId); if (!dv(div)) continue
    out.push({ id: e.id, group: 'approve', icon: 'mail', tone: 'gold', title: <>Approve email: {e.name}</>, meta: <>Awaiting founder approval · Preview, not sent</>, division: div, when: dateInTz(e.updatedAt), whenPrefix: 'Ready ', to: `/marketing?tab=email&email=${e.id}`, sort: dateInTz(e.updatedAt) })
  }
  for (const k of d.tasks.filter(k => dv(k.division) && k.status !== 'done' && (k.status === 'blocked' || (!!k.dueDate && k.dueDate < t)))) {
    out.push({ id: k.id, group: 'tasks', icon: 'checks', tone: k.status === 'blocked' ? 'bad' : 'warn', title: k.title, meta: <>{k.status === 'blocked' ? 'Blocked' : 'Overdue'} · {d.users.find(u => u.id === k.assigneeId)?.name ?? 'Unassigned'}</>, division: k.division, when: k.dueDate, whenPrefix: 'Due ', late: !!k.dueDate && k.dueDate < t, to: `/operations?task=${k.id}`, sort: k.dueDate ?? '' })
  }
  if (scope === 'all') {
    for (const r of d.automationRuns.filter(r => r.status === 'error' && !r.test)) {
      const au = d.automations.find(a => a.id === r.automationId)
      out.push({ id: r.id, group: 'system', icon: 'bolt', tone: 'bad', title: <>Automation error: {au?.name ?? r.event}</>, meta: r.error ?? r.steps.find(s => s.status === 'error')?.detail ?? 'A step failed', when: dateInTz(r.at), to: `/automations?tab=runs&run=${r.id}`, sort: dateInTz(r.at) })
    }
    for (const i of d.integrations.filter(i => i.status === 'connection-error')) out.push({ id: i.id, group: 'system', icon: 'link', tone: 'bad', title: <>Integration error: {i.name}</>, meta: i.notes || i.description, to: `/settings/integrations`, sort: '' })
  }
  for (const p of d.partials.filter(p => p.status === 'abandoned' && dv(FORM_DIVISION[p.formKey]))) {
    out.push({ id: p.id, group: 'decide', icon: 'edit', tone: '', title: <>Unfinished {FORM_LABEL[p.formKey].toLowerCase()}: {p.name ?? p.email ?? 'Anonymous'}</>, meta: <>Stopped at step {p.step} of {p.totalSteps} · No email is sent automatically</>, division: FORM_DIVISION[p.formKey], when: dateInTz(p.updatedAt), whenPrefix: 'Left ', to: `/applications?tab=partials&partial=${p.id}`, sort: 'z' + dateInTz(p.updatedAt) })
  }
  const order: QItem['group'][] = ['decide', 'money', 'approve', 'tasks', 'system']
  return out.sort((a, b) => (Number(!!b.late) - Number(!!a.late)) || order.indexOf(a.group) - order.indexOf(b.group) || a.sort.localeCompare(b.sort))
}

type MetricId = 'revenue' | 'outstanding' | 'upcoming' | 'pending' | 'coaching' | 'passes' | 'football' | 'orders' | 'contacts'
const METRIC_META: { id: MetricId; label: string; division?: DivisionId }[] = [
  { id: 'revenue', label: 'Revenue received' }, { id: 'outstanding', label: 'Outstanding balances' }, { id: 'upcoming', label: 'Upcoming experiences' },
  { id: 'pending', label: 'Pending applications' }, { id: 'coaching', label: 'Active coaching clients', division: 'strength' }, { id: 'passes', label: 'Active class passes', division: 'strength' },
  { id: 'football', label: 'Football members', division: 'strikers' }, { id: 'orders', label: 'Academy orders', division: 'academy' }, { id: 'contacts', label: 'New community contacts' },
]
const DEFAULT_METRICS: MetricId[] = ['revenue', 'outstanding', 'pending', 'upcoming', 'passes', 'contacts']
const KIND_LABEL: Record<string, string> = { deposit: 'Deposits', instalment: 'Instalments', full: 'Paid in full', pass: 'Class passes', order: 'Academy orders', membership: 'Memberships', coaching: 'Coaching' }

export default function Overview({ query }: PageProps) {
  const { scope } = useScope()
  const per = usePeriodQuery(query, 'month')
  const p = per.period
  const [metrics, setMetrics] = useLocalState<MetricId[]>('overview:metrics', DEFAULT_METRICS)
  const [customOpen, setCustomOpen] = useState(false)
  const [qFilter, setQFilter] = useState<'all' | QItem['group']>('all')
  const [qAll, setQAll] = useState(false)
  const bucket = bucketFor(p)
  const div = scope === 'all' ? '' : `&division=${scope}`
  const fdiv = scope === 'all' ? '' : `&div=${scope}`

  const data = useDB(d => {
    const dash = analytics.dashboard(p, scope, d)
    const rc = d.settings.reportingCurrency, fx = d.settings.fxToUSD
    const series = finance.revenueSeries(p.from, p.to, bucket, scope, d)
    const queue = needsYou(d, scope)
    const divisions = d.divisions.filter(x => scope === 'all' || x.id === scope)
    const t = today()
    const byDiv = divisions.map(x => ({
      dv: x, rev: finance.revenue(p, { division: x.id }, d),
      pending: dash.pending.filter(a => a.division === x.id).length,
      upcoming: d.experiences.filter(e => e.division === x.id && e.status === 'published' && e.endDate >= t).length + d.sessions.filter(s => s.division === x.id && s.status === 'scheduled' && dateInTz(s.start) >= t && dateInTz(s.start) <= addDays(t, 14)).length,
      tasks: d.tasks.filter(k => k.division === x.id && k.status !== 'done').length,
    }))
    const pays = finance.paymentsIn(p, { division: scope }, d)
    const kinds = scope === 'all' ? [] : Object.keys(KIND_LABEL).map(k => ({ k, v: sumConverted(pays.filter(x => x.kind === k).map(x => finance.netPayment(x, d)), rc, fx).amount })).filter(x => x.v > 0)
    const retreatApps = d.applications.filter(a => a.kind === 'retreat' && (scope === 'all' || a.division === scope))
    const statusCounts = (['new', 'under-review', 'info-requested', 'accepted', 'waitlisted', 'declined'] as const).map(s => ({ s, n: retreatApps.filter(a => a.status === s).length }))
    const funnel = scope === 'all' ? analytics.applicationFunnel(d) : (() => {
      const a = d.applications.filter(x => x.division === scope); const c = (ss: string[]) => a.filter(x => ss.includes(x.status)).length
      return [{ label: 'Started (partial forms)', value: d.partials.filter(x => FORM_DIVISION[x.formKey] === scope && x.status !== 'converted').length + a.length }, { label: 'Submitted', value: a.length }, { label: 'Reviewed', value: a.length - c(['new']) }, { label: 'Accepted', value: c(['accepted']) }]
    })()
    const weeks: { key: string; vals: Record<DivisionId, number> }[] = []
    const ws = keyOf(t, 'week')
    for (let i = 7; i >= 0; i--) {
      const from = addDays(ws, -7 * i), to = addDays(from, 6); const vals: Record<DivisionId, number> = { soul: 0, strength: 0, strikers: 0, academy: 0 }
      for (const r of d.registrations) { const day = dateInTz(r.at); if (day < from || day > to || r.status === 'cancelled') continue; const rd = registrationDivision(d, r); if (rd && (scope === 'all' || rd === scope)) vals[rd]++ }
      weeks.push({ key: from, vals })
    }
    const upcoming = dash.upcomingExp.slice(0, 5).map(e => { const f = experiences.fill(e, d); return { e, taken: f.taken, waitlist: f.waitlist } })
    const topBalances = dash.out.list.slice().sort((a, b) => Number(b.status === 'overdue') - Number(a.status === 'overdue') || (a.nextDue ?? '').localeCompare(b.nextDue ?? '')).slice(0, 6).map(o => ({ ...o, name: fullName(d.contacts.find(c => c.id === o.contactId)) }))
    const outBy = byCurrency(dash.out.list.map(o => ({ amount: o.balance, currency: o.invoice.currency })))
    const outRc = sumConverted(outBy, rc, fx)
    const overdueN = dash.out.list.filter(o => o.status === 'overdue').length
    const growth = contactGrowth(d, scope, 6)
    const ops = recentOps(d, scope, 12)
    const prevOrders = d.orders.filter(o => analytics.inP(o.at, analytics.previous(p))).length
    const appsIn = dash.apps.filter(a => analytics.inP(a.submittedAt, p)).length
    return { dash, rc, series, queue, byDiv, kinds, statusCounts, funnel, weeks, upcoming, topBalances, outBy, outRc, overdueN, growth, ops, prevOrders, appsIn, divisions, users: d.users }
  }, [p.from, p.to, scope, bucket])

  const { dash, rc } = data
  const fmtRc = rcFmt(rc)
  const scopeName = scope === 'all' ? 'All divisions' : data.divisions[0]?.name
  const visibleMetrics = METRIC_META.filter(m => metrics.includes(m.id) && (!m.division || scope === 'all' || m.division === scope))
  const seriesDivs = DIV_IDS.filter(x => scope === 'all' || x === scope)
  const divName = (id: DivisionId) => data.divisions.find(x => x.id === id)?.name ?? id

  const metricEl = (id: MetricId): ReactNode => {
    switch (id) {
      case 'revenue': return <Stat key={id} label="Revenue received" value={money0(dash.rev.reporting)} delta={delta(dash.rev.reporting.amount, dash.prevRev.reporting.amount)}
        hint={<span title={`By currency: ${listMoney(dash.rev.byCurrency)}`}>{delta(dash.rev.reporting.amount, dash.prevRev.reporting.amount) ? ' · ' : ''}at demo rates{dash.rev.byCurrency.length > 1 ? ` · ${listMoney(dash.rev.byCurrency)}` : ''}</span>}
        to={`/finance?tab=payments&period=custom&from=${p.from}&to=${p.to}${fdiv}`} />
      case 'outstanding': return <Stat key={id} label="Outstanding balances" value={data.outBy.length <= 1 ? money0(data.outBy[0] ?? { amount: 0, currency: rc }) : `≈ ${money0(data.outRc)}`}
        hint={<>{data.outBy.length > 1 ? `${listMoney(data.outBy)} · ` : ''}<span className={data.overdueN ? 'down' : ''}>{data.overdueN} overdue</span></>} to={`/finance?tab=outstanding${fdiv}`} />
      case 'upcoming': return <Stat key={id} label="Upcoming experiences" value={fmtNum(dash.upcomingExp.length)} hint={dash.upcomingExp[0] ? <>Next {fmtDate(dash.upcomingExp[0].startDate)}</> : 'None published'} to={`/experiences?when=upcoming${div}`} />
      case 'pending': return <Stat key={id} label="Pending applications" value={fmtNum(dash.pending.length)} hint={<>{dash.pending.filter(a => a.priority === 'high').length} high priority</>} to={`/applications?status=pending${div}`} />
      case 'coaching': return <Stat key={id} label="Active coaching clients" tone="strength" value={fmtNum(dash.activeCoaching.length)} hint="Sahra & Strength" to="/strength?tab=coaching" />
      case 'passes': return <Stat key={id} label="Active class passes" tone="strength" value={fmtNum(dash.activePasses.length)} hint="Fajr Move Club" to="/strength?tab=passes" />
      case 'football': return <Stat key={id} label="Football members" tone="strikers" value={fmtNum(dash.football.length)} hint="Active · unconfirmed offering" to="/football" />
      case 'orders': return <Stat key={id} label="Academy orders" tone="academy" value={fmtNum(dash.orders.length)} delta={delta(dash.orders.length, data.prevOrders)} hint={delta(dash.orders.length, data.prevOrders) ? undefined : 'Unconfirmed offering'} to="/academy?tab=orders" />
      case 'contacts': return <Stat key={id} label="New community contacts" value={fmtNum(dash.newContacts.length)} delta={delta(dash.newContacts.length, dash.prevContacts.length)} hint={delta(dash.newContacts.length, dash.prevContacts.length) ? undefined : `${dash.prevContacts.length} in previous period`} to={`/community?since=${p.from}${div}`} />
    }
  }

  const q = data.queue.filter(x => qFilter === 'all' || x.group === qFilter)
  const groups = (Object.keys(GROUP_LABEL) as QItem['group'][]).map(g => ({ g, n: data.queue.filter(x => x.group === g).length })).filter(x => x.n)
  const shown = qAll ? q : q.slice(0, 10)
  const grouped = qFilter === 'all' && !qAll
  const lateN = data.queue.filter(x => x.late).length
  const renderQ = (x: QItem) => <A key={x.group + x.id} to={x.to} className="ov-q">
            <span className={cx('ic', x.tone)}><Icon name={x.icon} /></span>
            <span className="grow" style={{ minWidth: 0 }}>
              <span className="t ellipsis" style={{ display: 'block' }}>{x.title}</span>
              <span className="m ellipsis" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{x.division && <DivDot id={x.division} />}<span className="ellipsis">{x.meta}</span></span>
            </span>
            {x.when && <span className={cx('xs tnum', x.late ? 'down' : 'faint')} style={{ whiteSpace: 'nowrap' }}>{whenText(x.when, x.whenPrefix)}</span>}
            <Icon name="chevron" size={14} className="faint" />
          </A>

  return <>
    <Styles />
    <PageHeader title="Overview" sub={<>{fmtDate(today(), { weekday: true, year: true })} · {scopeName} · {p.label}{per.key === 'custom' ? ` (${fmtRange(p.from, p.to)})` : ''}</>}
      actions={<>
        <PeriodControl value={per.key} custom={per.custom} onKey={per.setKey} onCustom={per.setCustom} />
        <Btn size="sm" icon="grid" onClick={() => setCustomOpen(true)}>Customize</Btn>
        <Btn size="sm" icon="chart" to="/analytics">Analytics</Btn>
      </>} />

    <div className="grid g-main-l">
      <Panel tight
        title={<span className="row gap8">Needs you <Badge tone={lateN ? 'bad' : 'neutral'} plain>{data.queue.length}</Badge>{lateN > 0 && <span className="xs down" style={{ fontWeight: 500 }}>{lateN} past due</span>}</span>}
        sub="Decisions and follow-ups. Nothing here is decided automatically."
        actions={groups.length > 1 ? <div className="row gap4 wrap hide-m" style={{ justifyContent: 'flex-end' }}>{[{ g: 'all' as const, n: data.queue.length }, ...groups].map(x => <button key={x.g} className="chip" aria-pressed={qFilter === x.g} onClick={() => { setQFilter(x.g); setQAll(false) }}>{x.g === 'all' ? 'All' : GROUP_LABEL[x.g]} <span className="tnum faint">{x.n}</span></button>)}</div> : undefined}
        footer={grouped ? (data.queue.length > groups.reduce((a, g) => a + Math.min(3, g.n), 0) ? <button className="btn ghost xs" onClick={() => setQAll(true)}>Show all {data.queue.length} as one list</button> : undefined) : q.length > 10 || qAll || qFilter !== 'all' ? <div className="row gap8">{q.length > 10 && <button className="btn ghost xs" onClick={() => setQAll(!qAll)}>{qAll ? 'Show fewer' : `Show all ${q.length}`}</button>}{(qAll || qFilter !== 'all') && <button className="btn ghost xs" onClick={() => { setQFilter('all'); setQAll(false) }}>Back to summary</button>}</div> : undefined}>
        {!q.length ? <Empty icon="checkCircle" title="Nothing waiting on you" body="No pending decisions, overdue balances or blocked work in this view." /> :
          grouped ? <div className="divide">{groups.map(g => { const items = data.queue.filter(x => x.group === g.g); return <div key={g.g}>
            <button className="ov-gh" onClick={() => setQFilter(g.g)}><span className="eyebrow">{GROUP_LABEL[g.g]}</span><span className="xs faint tnum">{g.n}</span>{items.some(x => x.late) && <span className="xs down">{items.filter(x => x.late).length} past due</span>}<span className="end xs faint">{g.n > 3 ? `View all ${g.n}` : ''}</span></button>
            {items.slice(0, 3).map(x => renderQ(x))}
          </div> })}</div>
          : <div className="divide">{shown.map(x => renderQ(x))}</div>}
      </Panel>

      <Panel title="Upcoming deadlines" sub="Applications closing, priority tasks and instalments, next three weeks" tight actions={<Btn size="xs" variant="ghost" to="/calendar">Calendar</Btn>}>
        {!dash.deadlines.length ? <div className="panel-b faint small">No deadlines in the next three weeks.</div> :
          <div>{dash.deadlines.map((x, i) => <A key={i} to={x.href} className="ov-dl"><span className={cx('w', x.date < today() && 'late')}>{relDay(x.date)}</span><span className="ellipsis">{x.label}</span></A>)}</div>}
      </Panel>
    </div>

    <div className="row between mt24 mb8">
      <div className="section-title" style={{ margin: 0 }}>Key figures <span className="faint xs" style={{ fontWeight: 400 }}>{p.label} · compared with the previous period where meaningful</span></div>
      <button className="btn ghost xs" onClick={() => setCustomOpen(true)}><Icon name="edit" size={12} />Choose metrics</button>
    </div>
    {visibleMetrics.length ? <div className="stats">{visibleMetrics.map(m => metricEl(m.id))}</div> : <div className="panel panel-b faint small">No metrics chosen. <button className="btn ghost xs" onClick={() => setCustomOpen(true)}>Choose metrics</button></div>}

    <div className="grid g-main-l mt16">
      <Panel title="Revenue received" sub={<>Simulated payments net of refunds · {rc} at demo rates · by {bucket}</>} actions={<Btn size="xs" variant="ghost" to={`/finance?tab=payments&period=custom&from=${p.from}&to=${p.to}${fdiv}`}>Payments</Btn>}>
        {data.series.every(s => seriesDivs.every(k => s[k] === 0)) ? <Empty icon="coins" title="No payments in this period" body="Try a longer period, such as This quarter." /> : <>
          <BarChart labels={data.series.map(s => s.key)} axisLabels={i => bucketLabel(data.series[i].key, bucket)} fmt={fmtRc} height={210}
            series={seriesDivs.map(k => ({ key: k, label: divName(k), color: DIV_COLORS[k], values: data.series.map(s => s[k]) }))}
            onBarClick={i => { const sp = bucketSpan(data.series[i].key, bucket, p); navigate(`/finance?tab=payments&period=custom&from=${sp.from}&to=${sp.to}${fdiv}`) }} />
          <div className="row between mt8 wrap"><Legend series={seriesDivs.map(k => ({ label: divName(k), color: DIV_COLORS[k] }))} /><span className="xs faint">Click a bar to see its payments</span></div>
        </>}
      </Panel>

      <Panel title={scope === 'all' ? 'Divisions' : 'Division'} sub={scope === 'all' ? 'One organisation, four divisions · revenue this period' : 'Revenue this period'} tight>
        <div className="divide">{data.byDiv.map(x => {
          const max = Math.max(1, ...data.byDiv.map(y => y.rev.reporting.amount))
          return <A key={x.dv.id} to={`/divisions/${x.dv.id}`} className="ov-div">
            <span className="row gap8" style={{ minWidth: 0 }}><DivTag id={x.dv.id} /></span>
            <span className="tnum small strong" title={`By currency: ${listMoney(x.rev.byCurrency)}`}>{money0(x.rev.reporting)}</span>
            <div className="bar sm" style={{ gridColumn: '1 / -1' }}><i style={{ width: `${x.rev.reporting.amount / max * 100}%`, background: DIV_COLORS[x.dv.id] }} /></div>
            <span className="facts"><span><b>{x.pending}</b> pending</span><span><b>{x.upcoming}</b> upcoming</span><span><b>{x.tasks}</b> open tasks</span>{x.rev.byCurrency.length > 1 && <span>{listMoney(x.rev.byCurrency)}</span>}</span>
          </A>
        })}</div>
        {scope !== 'all' && <div className="panel-b" style={{ borderTop: '1px solid var(--line)' }}>
          <div className="eyebrow mb8">Revenue by type</div>
          {data.kinds.length ? <HBars rows={data.kinds.map(k => ({ label: KIND_LABEL[k.k], value: k.v, color: DIV_COLORS[scope] }))} fmt={fmtRc} /> : <div className="faint small">No payments this period.</div>}
        </div>}
      </Panel>
    </div>

    <div className="grid g3 mt16">
      <Panel title="Retreat application pipeline" sub="Current status of every retreat application" actions={<Btn size="xs" variant="ghost" to={`/applications?kind=retreat${div}`}>Open</Btn>}>
        <HBars rows={data.statusCounts.map(s => ({ label: <Status value={s.s} />, value: s.n, color: s.s === 'accepted' ? 'var(--ok)' : s.s === 'declined' ? 'var(--text-3)' : 'var(--olive)', onClick: () => navigate(`/applications?kind=retreat&status=${s.s}${div}`) }))} />
        <div className="eyebrow mt16 mb8">Conversion{scope !== 'all' ? ` · ${data.divisions[0]?.short}` : ' · all forms'}</div>
        <Funnel steps={data.funnel} />
      </Panel>

      <Panel title="Registration activity" sub="Registrations per week, last 8 weeks" actions={<Btn size="xs" variant="ghost" to="/calendar">Calendar</Btn>}>
        {data.weeks.every(w => seriesDivs.every(k => w.vals[k] === 0)) ? <Empty icon="calendar" title="No registrations recently" /> : <>
          <BarChart labels={data.weeks.map(w => w.key)} axisLabels={i => fmtDate(data.weeks[i].key, { year: false })} height={170} fmt={n => fmtNum(Math.round(n))}
            series={seriesDivs.map(k => ({ key: k, label: divName(k), color: DIV_COLORS[k], values: data.weeks.map(w => w.vals[k]) }))} />
          <div className="xs faint mt8">{plural(data.weeks.reduce((a, w) => a + seriesDivs.reduce((b, k) => b + w.vals[k], 0), 0), 'registration')}, excluding cancellations</div>
        </>}
      </Panel>

      <Panel title="Community growth" sub={`Contacts${scope === 'all' ? '' : ` in ${data.divisions[0]?.short}`}, last 6 months`} actions={<Btn size="xs" variant="ghost" to={`/community${scope === 'all' ? '' : `?division=${scope}`}`}>Community</Btn>}>
        <LineChart labels={data.growth.map(g => g.key)} axisLabels={i => monthName(Number(data.growth[i].key.slice(5, 7)) - 1)} height={170}
          series={[{ key: 'total', label: 'Total contacts', color: 'var(--olive)', values: data.growth.map(g => g.total) }, { key: 'added', label: 'Added that month', color: 'var(--rust)', values: data.growth.map(g => g.added) }]} />
        <div className="row between mt8 xs faint"><span>{fmtNum(data.growth.at(-1)?.total ?? 0)} contacts</span><span>+{fmtNum(data.growth.at(-1)?.added ?? 0)} this month</span></div>
      </Panel>
    </div>

    <div className="grid g-main-l mt16">
      <Panel title="Outstanding payments" sub="Overdue first, then by next instalment" tight actions={<Btn size="xs" variant="ghost" to={`/finance?tab=outstanding${fdiv}`}>All balances</Btn>}>
        {!data.topBalances.length ? <div className="panel-b faint small">No outstanding balances.</div> :
          <div className="divide">{data.topBalances.map(o => <A key={o.invoice.id} to={`/finance?tab=invoices&invoice=${o.invoice.id}`} className="list-row">
            <DivDot id={o.invoice.division} />
            <span className="grow" style={{ minWidth: 0 }}><span className="strong ellipsis" style={{ display: 'block' }}>{o.name}</span><span className="xs faint">{o.invoice.number} · next due {fmtDate(o.nextDue)}</span></span>
            <Status value={o.status} />
            <span className="tnum strong" style={{ minWidth: 84, textAlign: 'right' }}>{fmtMoney({ amount: o.balance, currency: o.invoice.currency })}</span>
          </A>)}</div>}
      </Panel>

      <Panel title="Upcoming experiences" sub="Participants for application retreats, registrations for open events" tight actions={<Btn size="xs" variant="ghost" to={`/experiences${scope === 'all' ? '' : `?division=${scope}`}`}>All</Btn>}>
        {!data.upcoming.length ? <div className="panel-b faint small">Nothing published and upcoming.</div> :
          <div className="divide">{data.upcoming.map(({ e, taken, waitlist }) => <A key={e.id} to={`/experiences/${e.id}`} className="list-row">
            <span className="grow" style={{ minWidth: 0 }}>
              <span className="row gap4" style={{ minWidth: 0 }}><DivDot id={e.division} /><span className="strong ellipsis">{e.title}</span></span>
              <span className="xs faint row gap8 wrap">{fmtRange(e.startDate, e.endDate)}<Verified v={e.verification} compact />{waitlist > 0 && <span>{waitlist} waitlisted</span>}</span>
            </span>
            <span style={{ width: 110, flex: 'none' }}><Capacity taken={taken} capacity={e.capacity} /></span>
          </A>)}</div>}
      </Panel>
    </div>

    <div className="grid g-main-l mt16">
      <Panel title="Recent operational activity" sub={scope === 'all' ? 'Activity and audit log, latest 12' : 'Activity in this division, latest 12'} actions={<Btn size="xs" variant="ghost" to="/settings/audit">Audit log</Btn>}>
        <Timeline items={data.ops.map(o => ({ at: o.at, label: o.label, to: o.href, color: o.division ? DIV_COLORS[o.division] : undefined, meta: <span> · {data.users.find(u => u.id === o.who)?.name ?? 'Sahra Command'}</span> }))} empty="No recent activity." />
      </Panel>
      <Panel title="This period at a glance" sub={p.label}>
        <div className="ov-mini">
          <A to={`/finance?tab=payments&period=custom&from=${p.from}&to=${p.to}${fdiv}`}><div className="k">Payments</div><div className="v">{fmtNum(dash.rev.count)}</div></A>
          <A to={`/applications?from=${p.from}&to=${p.to}${div}`}><div className="k">Applications in</div><div className="v">{fmtNum(data.appsIn)}</div></A>
          <A to={`/finance?tab=outstanding&status=overdue${fdiv}`}><div className="k">Overdue balances</div><div className="v">{fmtNum(data.overdueN)}</div></A>
          <A to="/academy?tab=orders"><div className="k">Academy orders</div><div className="v">{fmtNum(dash.orders.length)}</div></A>
        </div>
        <div className="xs faint mt12">Revenue by original currency: {listMoney(dash.rev.byCurrency)}</div>
      </Panel>
    </div>

    <div className="ov-foot"><Icon name="info" size={13} />All figures are fictional demonstration data. Payments are simulated. Other currencies are converted to {rc} at fixed demo rates.</div>

    <MetricsModal open={customOpen} onClose={() => setCustomOpen(false)} value={metrics} onChange={setMetrics} scope={scope} />
  </>
}

function MetricsModal({ open, onClose, value, onChange, scope }: { open: boolean; onClose: () => void; value: MetricId[]; onChange: (v: MetricId[]) => void; scope: Scope }) {
  const toggle = (id: MetricId, on: boolean) => onChange(on ? METRIC_META.map(m => m.id).filter(x => x === id || value.includes(x)) : value.filter(x => x !== id))
  return <Modal open={open} onClose={onClose} title="Customize key figures" sub="Choose which metrics show on the overview. Saved for this browser session."
    footer={<><Btn variant="ghost" onClick={() => onChange(DEFAULT_METRICS)}>Reset to default</Btn><Btn variant="primary" onClick={onClose}>Done</Btn></>}>
    <div className="ov-cust">{METRIC_META.map(m => <label key={m.id}>
      <Switch checked={value.includes(m.id)} onChange={v => toggle(m.id, v)} />
      <span className="grow">{m.label}</span>
      {m.division && <span className="xs faint">{scope !== 'all' && m.division !== scope ? 'Hidden in this division' : <DivTag id={m.division} short />}</span>}
    </label>)}</div>
  </Modal>
}
