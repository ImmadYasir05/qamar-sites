import { useEffect, useState, type ReactNode } from 'react'
import type { PageProps } from '@/shell/routes'
import type { DB, DivisionId, ApplicationStatus } from '@/data/types'
import type { Period } from '@/services/finance'
import type { PeriodKey } from '@/services/analytics'
import { useDB } from '@/data/db'
import { useScope } from '@/shell/division'
import { navigate, setQuery } from '@/lib/router'
import { analytics, finance, experiences } from '@/services'
import { PageHeader, Panel, Stat, Btn, A, Status, DivTag, DivDot, Verified, Capacity, Empty, Modal, Switch, Tabs, Menu, Field, Callout, DataTable, Badge, Simulated, confirm, toast, useLocalState, type Column } from '@/ui/kit'
import { BarChart, LineChart, Legend, HBars, Funnel, DIV_COLORS } from '@/ui/charts'
import { Icon } from '@/ui/icons'
import { addDays, byCurrency, csv, download, fmtDate, fmtNum, fmtPct, fmtRange, dateInTz, today, sumConverted, monthName, diffDays } from '@/lib/format'
import { usePeriodQuery, PeriodControl, bucketFor, bucketKeys, bucketLabel, bucketSpan, keyOf, money0, rcFmt, listMoney, FORM_DIVISION, registrationDivision, attendanceDivision, campaignDivision, contactGrowth, Styles, DIV_IDS, type Bucket } from '@/pages/overview/shared'

type Scope = 'all' | DivisionId
type ReportId = 'overview' | 'revenue' | 'registrations' | 'applications' | 'occupancy' | 'training' | 'classes' | 'football' | 'orders' | 'community' | 'marketing' | 'tasks'
const REPORTS: { id: ReportId; label: string; fin?: boolean }[] = [
  { id: 'overview', label: 'Organisation' }, { id: 'revenue', label: 'Revenue', fin: true }, { id: 'registrations', label: 'Registrations' },
  { id: 'applications', label: 'Applications' }, { id: 'occupancy', label: 'Occupancy' }, { id: 'training', label: 'Training' },
  { id: 'classes', label: 'Class passes' }, { id: 'football', label: 'Football' }, { id: 'orders', label: 'Resource orders', fin: true },
  { id: 'community', label: 'Community' }, { id: 'marketing', label: 'Marketing' }, { id: 'tasks', label: 'Tasks' },
]
interface Ctx { p: Period; prev: Period; compare: boolean; dv: Scope; bucket: Bucket; scopeLabel: string }
interface SavedReport { id: string; name: string; report: ReportId; period: PeriodKey; from?: string; to?: string; compare: boolean; division: Scope; savedAt: string }
type Row = (string | number)[]

const inDv = (dv: Scope, x?: DivisionId) => dv === 'all' || x === dv
const inP = (iso: string | undefined, p: Period) => !!iso && analytics.inP(iso, p)
const pct = (a: number, b: number) => b ? fmtPct(a / b) : '—'
const chg = (c: Ctx, cur: number, prev: number) => c.compare && prev > 0 ? { value: (cur - prev) / prev, label: 'vs previous' } : undefined
const prevHint = (c: Ctx, prev: ReactNode) => c.compare ? <>Previous: {prev}</> : undefined
const KIND_LABEL: Record<string, string> = { deposit: 'Deposits', instalment: 'Instalments', full: 'Paid in full', pass: 'Class passes', order: 'Academy orders', membership: 'Memberships', coaching: 'Coaching' }

// ------------------------------------------------------------ frame
function Report({ c, id, title, sub, rows, children, actions }: { c: Ctx; id: ReportId; title: string; sub?: ReactNode; rows: () => Row[]; children: ReactNode; actions?: ReactNode }) {
  const fin = REPORTS.find(r => r.id === id)?.fin
  const exportCsv = () => {
    const body = rows()
    const head: Row[] = [['Sahra Command: fictional demonstration data'], ['Report', title], ['Period', `${c.p.from} to ${c.p.to}`], ['Division', c.scopeLabel], []]
    download(`sahra-command-${id}-${c.p.from}-to-${c.p.to}${c.dv === 'all' ? '' : '-' + c.dv}.csv`, csv([...head, ...body]))
    toast('CSV downloaded. It holds fictional aggregated figures only.')
  }
  return <section className="page-in">
    <div className="row between wrap mb12" style={{ gap: 10 }}>
      <div style={{ minWidth: 0 }}><h2 style={{ fontSize: 15 }}>{title}</h2>{sub && <div className="small muted mt4">{sub}</div>}</div>
      <div className="row gap8">{actions}<Btn size="sm" icon="download" perm={fin ? 'finance.export' : undefined} onClick={exportCsv}>Export CSV</Btn></div>
    </div>
    <div className="col gap16">{children}</div>
  </section>
}
const NotInDivision = ({ name }: { name: string }) => <Empty icon="filter" title={`This report covers ${name}`} body="Choose All divisions or that division in the filter above to see it." />

// ------------------------------------------------------------ 1. organisation
function OrgReport({ c }: { c: Ctx }) {
  const data = useDB(d => d.divisions.filter(x => inDv(c.dv, x.id)).map(x => {
    const per = (p: Period) => ({
      rev: finance.revenue(p, { division: x.id }, d),
      regs: d.registrations.filter(r => r.status !== 'cancelled' && inP(r.at, p) && registrationDivision(d, r) === x.id).length,
      apps: d.applications.filter(a => a.division === x.id && inP(a.submittedAt, p)).length,
      contacts: d.contacts.filter(k => k.divisions.includes(x.id) && inP(k.createdAt, p)).length,
      att: d.attendance.filter(a => inP(a.at, p) && attendanceDivision(d, a) === x.id).length,
      tasks: d.tasks.filter(k => k.division === x.id && inP(k.completedAt, p)).length,
    })
    return { dv: x, cur: per(c.p), prev: per(c.prev) }
  }), [c.p.from, c.p.to, c.dv])
  const rc = useDB(d => d.settings.reportingCurrency)
  const sum = (f: (r: typeof data[number]['cur']) => number, k: 'cur' | 'prev') => data.reduce((a, r) => a + f(r[k]), 0)
  const revCur = sum(r => r.rev.reporting.amount, 'cur'), revPrev = sum(r => r.rev.reporting.amount, 'prev')
  const m = (n: number) => money0({ amount: n, currency: rc })
  const cols: Column<typeof data[number]>[] = [
    { key: 'dv', header: 'Division', render: r => <DivTag id={r.dv.id} />, sort: r => r.dv.name },
    { key: 'rev', header: `Revenue (${rc})`, num: true, render: r => <span title={listMoney(r.cur.rev.byCurrency)}>{money0(r.cur.rev.reporting)}</span>, sort: r => r.cur.rev.reporting.amount },
    ...(c.compare ? [{ key: 'prev', header: 'Previous', num: true, render: (r: typeof data[number]) => <span className="faint">{money0(r.prev.rev.reporting)}</span>, sort: (r: typeof data[number]) => r.prev.rev.reporting.amount }] : []),
    { key: 'regs', header: 'Registrations', num: true, render: r => fmtNum(r.cur.regs), sort: r => r.cur.regs },
    { key: 'apps', header: 'Applications', num: true, render: r => fmtNum(r.cur.apps), sort: r => r.cur.apps },
    { key: 'contacts', header: 'New contacts', num: true, render: r => fmtNum(r.cur.contacts), sort: r => r.cur.contacts },
    { key: 'att', header: 'Check-ins', num: true, render: r => fmtNum(r.cur.att), sort: r => r.cur.att },
    { key: 'tasks', header: 'Tasks done', num: true, render: r => fmtNum(r.cur.tasks), sort: r => r.cur.tasks },
  ]
  const rows = (): Row[] => [['Division', `Revenue ${rc} (demo rates)`, 'Revenue by currency', 'Previous revenue', 'Registrations', 'Applications', 'New contacts', 'Check-ins', 'Tasks completed'], ...data.map(r => [r.dv.name, (r.cur.rev.reporting.amount / 100).toFixed(2), listMoney(r.cur.rev.byCurrency), (r.prev.rev.reporting.amount / 100).toFixed(2), r.cur.regs, r.cur.apps, r.cur.contacts, r.cur.att, r.cur.tasks])]
  return <Report c={c} id="overview" title="Organisation overview" sub={`Every division side by side · ${c.p.label}`} rows={rows}>
    <div className="stats">
      <Stat label="Revenue received" value={m(revCur)} delta={chg(c, revCur, revPrev)} hint={prevHint(c, m(revPrev)) ?? 'At demo rates'} />
      <Stat label="Registrations" value={fmtNum(sum(r => r.regs, 'cur'))} delta={chg(c, sum(r => r.regs, 'cur'), sum(r => r.regs, 'prev'))} hint={prevHint(c, sum(r => r.regs, 'prev'))} />
      <Stat label="Applications" value={fmtNum(sum(r => r.apps, 'cur'))} delta={chg(c, sum(r => r.apps, 'cur'), sum(r => r.apps, 'prev'))} hint={prevHint(c, sum(r => r.apps, 'prev'))} />
      <Stat label="New contacts" value={fmtNum(sum(r => r.contacts, 'cur'))} delta={chg(c, sum(r => r.contacts, 'cur'), sum(r => r.contacts, 'prev'))} hint={prevHint(c, sum(r => r.contacts, 'prev'))} />
      <Stat label="Check-ins" value={fmtNum(sum(r => r.att, 'cur'))} delta={chg(c, sum(r => r.att, 'cur'), sum(r => r.att, 'prev'))} hint={prevHint(c, sum(r => r.att, 'prev'))} />
    </div>
    <Panel title="By division" sub="Click a division to open its workspace" tight>
      <DataTable rows={data} columns={cols} rowKey={r => r.dv.id} onRowClick={r => navigate(`/divisions/${r.dv.id}`)} dense
        mobileCard={r => <><div className="row between"><DivTag id={r.dv.id} /><span className="strong tnum">{money0(r.cur.rev.reporting)}</span></div><div className="xs faint mt4">{r.cur.regs} registrations · {r.cur.apps} applications · {r.cur.contacts} new contacts · {r.cur.att} check-ins</div></>} />
    </Panel>
    <Panel title="Revenue share" sub={`${rc} at demo rates`}>
      <HBars rows={data.map(r => ({ label: r.dv.name, value: r.cur.rev.reporting.amount, color: DIV_COLORS[r.dv.id], onClick: () => navigate(`/finance?tab=payments&period=custom&from=${c.p.from}&to=${c.p.to}&div=${r.dv.id}`) }))} fmt={rcFmt(rc)} />
    </Panel>
  </Report>
}

// ------------------------------------------------------------ 2. revenue
function RevenueReport({ c }: { c: Ctx }) {
  const data = useDB(d => {
    const rc = d.settings.reportingCurrency, fx = d.settings.fxToUSD
    const series = finance.revenueSeries(c.p.from, c.p.to, c.bucket, c.dv, d)
    const cur = finance.revenue(c.p, { division: c.dv }, d), prev = finance.revenue(c.prev, { division: c.dv }, d)
    const divs = d.divisions.filter(x => inDv(c.dv, x.id)).map(x => ({ dv: x, cur: finance.revenue(c.p, { division: x.id }, d), prev: finance.revenue(c.prev, { division: x.id }, d) }))
    const pays = finance.paymentsIn(c.p, { division: c.dv }, d)
    const kinds = Object.keys(KIND_LABEL).map(k => ({ k, v: sumConverted(pays.filter(x => x.kind === k).map(x => finance.netPayment(x, d)), rc, fx).amount, n: pays.filter(x => x.kind === k).length })).filter(x => x.n)
    const exps = d.experiences.filter(e => inDv(c.dv, e.division)).map(e => { const f = finance.experienceFinance(e.id, d); const base = f.billedRc.amount > 0 ? f.billedRc.amount : f.received.amount; return { e, f, margin: { amount: base - f.costForecast.amount, currency: rc } } }).filter(x => x.f.hasData || x.f.billed.length).sort((a, b) => b.f.received.amount - a.f.received.amount)
    const refunds = d.refunds.filter(r => inP(r.at, c.p) && inDv(c.dv, d.payments.find(p => p.id === r.paymentId)?.division)).map(r => r.amount)
    return { rc, series, cur, prev, divs, kinds, exps, refunds: byCurrency(refunds), out: finance.outstandingTotal(d).list.filter(o => inDv(c.dv, o.invoice.division)) }
  }, [c.p.from, c.p.to, c.dv, c.bucket])
  const { rc } = data, fmtRc = rcFmt(rc)
  const divIds = DIV_IDS.filter(x => inDv(c.dv, x))
  const outBy = byCurrency(data.out.map(o => ({ amount: o.balance, currency: o.invoice.currency })))
  const expCols: Column<typeof data.exps[number]>[] = [
    { key: 'e', header: 'Experience', render: r => <div style={{ minWidth: 0 }}><span className="row gap4" style={{ minWidth: 0 }}><DivDot id={r.e.division} /><A to={`/experiences/${r.e.id}`} className="strong ellipsis">{r.e.title}</A></span><span className="xs faint">{fmtRange(r.e.startDate, r.e.endDate)}</span></div>, sort: r => r.e.startDate },
    { key: 'rec', header: 'Received', num: true, render: r => <span title={listMoney(r.f.receivedByCurrency)}>{money0(r.f.received)}{r.f.receivedByCurrency.some(m => m.currency !== rc) && <div className="xs faint">{listMoney(r.f.receivedByCurrency)}</div>}</span>, sort: r => r.f.received.amount },
    { key: 'bil', header: 'Billed', num: true, render: r => <span>{listMoney(r.f.billed)}</span>, sort: r => r.f.billedRc.amount },
    { key: 'out', header: 'Outstanding', num: true, render: r => <span className={r.f.outstanding.some(m => m.amount > 0) ? '' : 'faint'}>{listMoney(r.f.outstanding.filter(m => m.amount > 0))}</span> },
    { key: 'cost', header: 'Costs (actual)', num: true, render: r => money0(r.f.costActual), sort: r => r.f.costActual.amount },
    { key: 'fc', header: 'Costs (incl. forecast)', num: true, hideBelow: 900, render: r => <span className="faint">{money0(r.f.costForecast)}</span>, sort: r => r.f.costForecast.amount },
    { key: 'mg', header: <span title="Billed, or received where nothing was invoiced, minus all recorded and forecast costs">Projected margin</span>, num: true, render: r => <span className={r.margin.amount < 0 ? 'down' : ''}>{money0(r.margin)}</span>, sort: r => r.margin.amount },
  ]
  const rows = (): Row[] => [
    ['Revenue by division'], ['Division', 'Currency', 'Received', 'Previous period'],
    ...data.divs.flatMap(x => x.cur.byCurrency.length ? x.cur.byCurrency.map(m => [x.dv.name, m.currency, (m.amount / 100).toFixed(2), ((x.prev.byCurrency.find(p => p.currency === m.currency)?.amount ?? 0) / 100).toFixed(2)]) : [[x.dv.name, rc, '0.00', ((x.prev.byCurrency.find(p => p.currency === rc)?.amount ?? 0) / 100).toFixed(2)]]),
    [], ['Revenue by experience (all dates)'], ['Experience', 'Division', `Received ${rc} (demo rates)`, 'Received by currency', 'Billed by currency', 'Outstanding by currency', `Costs actual ${rc}`, `Costs incl. forecast ${rc}`, `Projected margin ${rc}`],
    ...data.exps.map(x => [`${x.e.title} (${x.e.startDate})`, x.e.division, (x.f.received.amount / 100).toFixed(2), listMoney(x.f.receivedByCurrency), listMoney(x.f.billed), listMoney(x.f.outstanding), (x.f.costActual.amount / 100).toFixed(2), (x.f.costForecast.amount / 100).toFixed(2), (x.margin.amount / 100).toFixed(2)]),
  ]
  return <Report c={c} id="revenue" title="Revenue by division and experience" sub={<>Simulated payments net of refunds. Totals in {rc} use fixed demo rates; original currencies shown alongside.</>} rows={rows} actions={<Simulated>Simulated payments</Simulated>}>
    <div className="stats">
      <Stat label={`Received (${rc})`} value={money0(data.cur.reporting)} delta={chg(c, data.cur.reporting.amount, data.prev.reporting.amount)} hint={prevHint(c, money0(data.prev.reporting)) ?? 'At demo rates'} to={`/finance?tab=payments&period=custom&from=${c.p.from}&to=${c.p.to}${c.dv === 'all' ? '' : `&div=${c.dv}`}`} />
      <Stat label="By original currency" value={<span style={{ fontSize: 15 }}>{listMoney(data.cur.byCurrency)}</span>} hint={`${fmtNum(data.cur.count)} payments`} />
      <Stat label="Refunded" value={<span style={{ fontSize: 15 }}>{listMoney(data.refunds)}</span>} hint="Simulated refunds" />
      <Stat label="Outstanding now" value={<span style={{ fontSize: 15 }}>{listMoney(outBy)}</span>} hint={`${data.out.length} invoices`} to={`/finance?tab=outstanding${c.dv === 'all' ? '' : `&div=${c.dv}`}`} />
    </div>
    <div className="grid g-main-l">
      <Panel title="Revenue over time" sub={`${rc} at demo rates · by ${c.bucket} · click a bar for its payments`}>
        <BarChart labels={data.series.map(s => s.key)} axisLabels={i => bucketLabel(data.series[i].key, c.bucket)} fmt={fmtRc} height={220}
          series={divIds.map(k => ({ key: k, label: data.divs.find(x => x.dv.id === k)?.dv.name ?? k, color: DIV_COLORS[k], values: data.series.map(s => s[k]) }))}
          onBarClick={i => { const sp = bucketSpan(data.series[i].key, c.bucket, c.p); navigate(`/finance?tab=payments&period=custom&from=${sp.from}&to=${sp.to}${c.dv === 'all' ? '' : `&div=${c.dv}`}`) }} />
        <div className="mt8"><Legend series={data.divs.map(x => ({ label: x.dv.name, color: DIV_COLORS[x.dv.id] }))} /></div>
      </Panel>
      <Panel title="By payment type" sub={`${rc} at demo rates`}>
        {data.kinds.length ? <HBars rows={data.kinds.map(k => ({ label: KIND_LABEL[k.k], value: k.v, note: `· ${k.n}`, onClick: () => navigate(`/finance?tab=payments&period=custom&from=${c.p.from}&to=${c.p.to}&kind=${k.k}${c.dv === 'all' ? '' : `&div=${c.dv}`}`) }))} fmt={fmtRc} /> : <div className="faint small">No payments in this period.</div>}
      </Panel>
    </div>
    <Panel title="By division" tight>
      <DataTable rows={data.divs} rowKey={r => r.dv.id} dense onRowClick={r => navigate(`/finance?tab=payments&period=custom&from=${c.p.from}&to=${c.p.to}&div=${r.dv.id}`)} columns={[
        { key: 'dv', header: 'Division', render: r => <DivTag id={r.dv.id} /> },
        { key: 'cur', header: 'By currency', render: r => listMoney(r.cur.byCurrency) },
        { key: 'rc', header: `Total (${rc}, demo rates)`, num: true, render: r => money0(r.cur.reporting), sort: r => r.cur.reporting.amount },
        ...(c.compare ? [{ key: 'prev', header: 'Previous period', num: true, render: (r: typeof data.divs[number]) => <span className="faint">{money0(r.prev.reporting)}</span> }, { key: 'chg', header: 'Change', num: true, render: (r: typeof data.divs[number]) => r.prev.reporting.amount ? <span className={r.cur.reporting.amount >= r.prev.reporting.amount ? 'up' : 'down'}>{fmtPct((r.cur.reporting.amount - r.prev.reporting.amount) / r.prev.reporting.amount)}</span> : <span className="faint">—</span> }] : []),
        { key: 'n', header: 'Payments', num: true, render: r => fmtNum(r.cur.count) },
      ]} />
    </Panel>
    <Panel title="By experience" sub="All dates for each experience, not limited to the period. Costs include recorded expenses; forecast costs are estimates." tight>
      <DataTable rows={data.exps} columns={expCols} rowKey={r => r.e.id} dense onRowClick={r => navigate(`/experiences/${r.e.id}`)} initialSort={{ key: 'rec', dir: -1 }}
        empty={<Empty icon="coins" title="No experience finances yet" />}
        mobileCard={r => <><div className="strong">{r.e.title}</div><div className="xs faint mt4">Received {money0(r.f.received)} · Billed {listMoney(r.f.billed)} · Costs {money0(r.f.costActual)} · Margin {money0(r.margin)}</div></>} />
    </Panel>
  </Report>
}

// ------------------------------------------------------------ 3. registrations
function RegistrationsReport({ c }: { c: Ctx }) {
  const data = useDB(d => {
    const scoped = (p: Period) => d.registrations.filter(r => inP(r.at, p) && inDv(c.dv, registrationDivision(d, r)))
    const cur = scoped(c.p), prev = scoped(c.prev)
    const keys = bucketKeys(c.p, c.bucket)
    const byBucket = keys.map(k => { const v: Record<DivisionId, number> = { soul: 0, strength: 0, strikers: 0, academy: 0 }; for (const r of cur) { if (r.status === 'cancelled' || keyOf(dateInTz(r.at), c.bucket) !== k) continue; const rd = registrationDivision(d, r); if (rd) v[rd]++ } return { k, v } })
    const groups = new Map<string, { label: string; division?: DivisionId; to: string; registered: number; waitlisted: number; cancelled: number; kind: string }>()
    for (const r of cur) {
      const s = r.sessionId ? d.sessions.find(x => x.id === r.sessionId) : undefined, e = r.experienceId ? d.experiences.find(x => x.id === r.experienceId) : undefined
      const key = e ? `e:${e.id}` : s ? `s:${s.seriesId ?? s.title}` : 'other'
      const g = groups.get(key) ?? { label: e?.title ?? s?.title ?? 'Other', division: e?.division ?? s?.division, to: e ? `/experiences/${e.id}` : '/calendar', registered: 0, waitlisted: 0, cancelled: 0, kind: e ? e.type : s?.kind ?? '' }
      g[r.status]++; groups.set(key, g)
    }
    const sources = new Map<string, number>(); for (const r of cur) sources.set(r.source, (sources.get(r.source) ?? 0) + 1)
    return { cur, prev, byBucket, groups: [...groups.values()].sort((a, b) => b.registered - a.registered), sources: [...sources.entries()].sort((a, b) => b[1] - a[1]), divs: d.divisions }
  }, [c.p.from, c.p.to, c.dv, c.bucket])
  const live = (l: typeof data.cur) => l.filter(r => r.status !== 'cancelled').length
  const divIds = DIV_IDS.filter(x => inDv(c.dv, x))
  const rows = (): Row[] => [['Offering', 'Division', 'Type', 'Registered', 'Waitlisted', 'Cancelled'], ...data.groups.map(g => [g.label, g.division ?? '', g.kind, g.registered, g.waitlisted, g.cancelled]), [], ['Bucket', ...divIds], ...data.byBucket.map(b => [b.k, ...divIds.map(k => b.v[k])])]
  return <Report c={c} id="registrations" title="Registration trends" sub="Class, session and experience registrations recorded in the period" rows={rows}>
    <div className="stats">
      <Stat label="Registrations" value={fmtNum(live(data.cur))} delta={chg(c, live(data.cur), live(data.prev))} hint={prevHint(c, live(data.prev)) ?? 'Excluding cancellations'} />
      <Stat label="Waitlisted" value={fmtNum(data.cur.filter(r => r.status === 'waitlisted').length)} />
      <Stat label="Cancelled" value={fmtNum(data.cur.filter(r => r.status === 'cancelled').length)} hint={pct(data.cur.filter(r => r.status === 'cancelled').length, data.cur.length) + ' of all'} />
      <Stat label="Offerings with registrations" value={fmtNum(data.groups.length)} />
    </div>
    <div className="grid g-main-l">
      <Panel title="Registrations over time" sub={`By ${c.bucket}, excluding cancellations`}>
        {!live(data.cur) ? <Empty icon="calendar" title="No registrations in this period" body="Try a longer period." /> : <>
          <BarChart labels={data.byBucket.map(b => b.k)} axisLabels={i => bucketLabel(data.byBucket[i].k, c.bucket)} height={210} fmt={n => fmtNum(Math.round(n))}
            series={divIds.map(k => ({ key: k, label: data.divs.find(x => x.id === k)?.name ?? k, color: DIV_COLORS[k], values: data.byBucket.map(b => b.v[k]) }))} />
          <div className="mt8"><Legend series={divIds.map(k => ({ label: data.divs.find(x => x.id === k)?.name ?? k, color: DIV_COLORS[k] }))} /></div>
        </>}
      </Panel>
      <Panel title="By source">{data.sources.length ? <HBars rows={data.sources.map(([s, n]) => ({ label: s, value: n }))} /> : <div className="faint small">No registrations.</div>}</Panel>
    </div>
    <Panel title="By offering" sub="Recurring sessions are grouped by series" tight>
      <DataTable rows={data.groups} rowKey={g => g.label + g.to} dense onRowClick={g => navigate(g.to)} initialSort={{ key: 'reg', dir: -1 }} empty={<Empty icon="calendar" title="No registrations in this period" />} columns={[
        { key: 'l', header: 'Offering', render: g => <span className="row gap4"><DivDot id={g.division} /><span className="strong">{g.label}</span></span>, sort: g => g.label },
        { key: 'k', header: 'Type', render: g => <span className="muted">{g.kind}</span> },
        { key: 'reg', header: 'Registered', num: true, render: g => fmtNum(g.registered), sort: g => g.registered },
        { key: 'w', header: 'Waitlisted', num: true, render: g => fmtNum(g.waitlisted), sort: g => g.waitlisted },
        { key: 'x', header: 'Cancelled', num: true, render: g => fmtNum(g.cancelled), sort: g => g.cancelled },
      ]} mobileCard={g => <><div className="strong">{g.label}</div><div className="xs faint mt4">{g.registered} registered · {g.waitlisted} waitlisted · {g.cancelled} cancelled</div></>} />
    </Panel>
  </Report>
}

// ------------------------------------------------------------ 4. applications
const OPEN: ApplicationStatus[] = ['new', 'under-review', 'info-requested']
function ApplicationsReport({ c }: { c: Ctx }) {
  const [allDates, setAllDates] = useState(false)
  const data = useDB(d => {
    const within = (iso: string, p: Period) => allDates || inP(iso, p)
    const apps = d.applications.filter(a => inDv(c.dv, a.division) && within(a.submittedAt, c.p))
    const prevApps = d.applications.filter(a => inDv(c.dv, a.division) && inP(a.submittedAt, c.prev))
    const partials = d.partials.filter(p => p.status !== 'converted' && inDv(c.dv, FORM_DIVISION[p.formKey]) && FORM_DIVISION[p.formKey] && within(p.startedAt, c.p))
    const n = (s: ApplicationStatus[]) => apps.filter(a => s.includes(a.status)).length
    const funnel = [{ label: 'Started (incl. unfinished forms)', value: partials.length + apps.length }, { label: 'Submitted', value: apps.length }, { label: 'Reviewed', value: apps.length - n(['new']) }, { label: 'Accepted', value: n(['accepted']) }]
    const decisionDays = (a: typeof apps[number]) => { const h = a.history.find(x => ['accepted', 'declined', 'waitlisted'].includes(x.to)); return h ? diffDays(dateInTz(h.at), dateInTz(a.submittedAt)) : undefined }
    const byExp = new Map<string, { id?: string; label: string; division: DivisionId; list: typeof apps }>()
    for (const a of apps) { const e = d.experiences.find(x => x.id === a.experienceId); const k = e?.id ?? `kind:${a.kind}`; const g = byExp.get(k) ?? { id: e?.id, label: e?.title ?? `${a.kind.charAt(0).toUpperCase() + a.kind.slice(1)} (no experience)`, division: a.division, list: [] }; g.list.push(a); byExp.set(k, g) }
    const rows = [...byExp.values()].map(g => {
      const s = (st: ApplicationStatus[]) => g.list.filter(a => st.includes(a.status)).length
      const days = g.list.map(decisionDays).filter((x): x is number => x !== undefined).sort((a, b) => a - b)
      return { ...g, submitted: g.list.length, open: s(OPEN), accepted: s(['accepted']), waitlisted: s(['waitlisted']), declined: s(['declined', 'withdrawn']), median: days.length ? days[Math.floor(days.length / 2)] : undefined }
    }).sort((a, b) => b.submitted - a.submitted)
    const statuses = (['new', 'under-review', 'info-requested', 'accepted', 'waitlisted', 'declined', 'withdrawn'] as ApplicationStatus[]).map(s => ({ s, n: n([s]) }))
    return { apps, prevApps, partials, funnel, rows, statuses }
  }, [c.p.from, c.p.to, c.dv, allDates])
  const acc = data.apps.filter(a => a.status === 'accepted').length, decided = data.apps.filter(a => ['accepted', 'declined', 'waitlisted'].includes(a.status)).length
  const rows = (): Row[] => [['Experience', 'Division', 'Submitted', 'Open', 'Accepted', 'Waitlisted', 'Declined or withdrawn', 'Acceptance rate of decided', 'Median days to decision'], ...data.rows.map(r => [r.label, r.division, r.submitted, r.open, r.accepted, r.waitlisted, r.declined, r.accepted + r.waitlisted + r.declined ? (r.accepted / (r.accepted + r.waitlisted + r.declined)).toFixed(2) : '', r.median ?? '']), [], ['Funnel step', 'Count'], ...data.funnel.map(f => [f.label, f.value])]
  const q = c.dv === 'all' ? '' : `&division=${c.dv}`
  return <Report c={c} id="applications" title="Application conversion" sub={<>From first form step to a decision made by a person. {allDates ? 'All dates.' : `Submitted ${c.p.label.toLowerCase()}.`}</>} rows={rows}
    actions={<Switch checked={allDates} onChange={setAllDates} label={<span className="small">All dates</span>} />}>
    <div className="stats">
      <Stat label="Submitted" value={fmtNum(data.apps.length)} delta={allDates ? undefined : chg(c, data.apps.length, data.prevApps.length)} hint={allDates ? undefined : prevHint(c, data.prevApps.length)} to={`/applications?status=all${q}`} />
      <Stat label="Awaiting a decision" value={fmtNum(data.apps.filter(a => OPEN.includes(a.status)).length)} to={`/applications?status=pending${q}`} />
      <Stat label="Accepted" value={fmtNum(acc)} hint={decided ? `${pct(acc, decided)} of decided` : 'None decided yet'} />
      <Stat label="Unfinished forms" value={fmtNum(data.partials.filter(p => p.status === 'abandoned').length)} hint="Abandoned partway" to="/applications?tab=partials" />
    </div>
    {!data.apps.length && !data.partials.length ? <Panel><Empty icon="file" title="No applications in this period" body="Turn on All dates, or choose a longer period such as This year." action={<Btn size="sm" onClick={() => setAllDates(true)}>Show all dates</Btn>} /></Panel> : <>
      <div className="grid g2">
        <Panel title="Funnel" sub="Each step as a share of the step before"><Funnel steps={data.funnel} /></Panel>
        <Panel title="By status" sub="Click a status to open those applications">
          <HBars rows={data.statuses.filter(s => s.n).map(s => ({ label: <Status value={s.s} />, value: s.n, color: s.s === 'accepted' ? 'var(--ok)' : ['declined', 'withdrawn'].includes(s.s) ? 'var(--text-3)' : 'var(--olive)', onClick: () => navigate(`/applications?status=${s.s}${q}`) }))} />
        </Panel>
      </div>
      <Panel title="By experience" sub="Decisions are always made by a person. Median counts days from submission to the first decision." tight>
        <DataTable rows={data.rows} rowKey={r => r.label} dense onRowClick={r => navigate(r.id ? `/applications?experience=${r.id}` : `/applications?kind=${r.list[0]?.kind}${q}`)} columns={[
          { key: 'l', header: 'Experience', render: r => <span className="row gap4" style={{ minWidth: 0 }}><DivDot id={r.division} /><span className="strong ellipsis">{r.label}</span></span>, sort: r => r.label },
          { key: 's', header: 'Submitted', num: true, render: r => fmtNum(r.submitted), sort: r => r.submitted },
          { key: 'o', header: 'Open', num: true, render: r => r.open ? <Badge tone="warn" plain>{r.open}</Badge> : <span className="faint">0</span>, sort: r => r.open },
          { key: 'a', header: 'Accepted', num: true, render: r => fmtNum(r.accepted), sort: r => r.accepted },
          { key: 'w', header: 'Waitlisted', num: true, render: r => fmtNum(r.waitlisted) },
          { key: 'd', header: 'Declined', num: true, render: r => fmtNum(r.declined) },
          { key: 'r', header: 'Acceptance', num: true, render: r => pct(r.accepted, r.accepted + r.waitlisted + r.declined) },
          { key: 'm', header: 'Median days', num: true, render: r => r.median ?? <span className="faint">—</span>, sort: r => r.median ?? 999 },
        ]} mobileCard={r => <><div className="strong">{r.label}</div><div className="xs faint mt4">{r.submitted} submitted · {r.open} open · {r.accepted} accepted · {r.declined} declined</div></>} />
      </Panel>
    </>}
  </Report>
}

// ------------------------------------------------------------ 5. occupancy
function OccupancyReport({ c }: { c: Ctx }) {
  const data = useDB(d => {
    const t = today()
    const rowFor = (e: DB['experiences'][number]) => {
      const ps = d.participants.filter(x => x.experienceId === e.id)
      const f = experiences.fill(e, d)
      const confirmed = e.applicationRequired ? ps.filter(x => x.status === 'confirmed' || x.status === 'attended').length : f.taken, pending = e.applicationRequired ? ps.filter(x => x.status === 'pending-payment').length : 0
      const attended = e.applicationRequired ? ps.filter(x => x.status === 'attended').length : d.attendance.filter(a => a.experienceId === e.id).length
      return { e, confirmed, pending, taken: f.taken, waitlist: f.waitlist, openApps: e.applicationRequired ? f.pending : 0, attended }
    }
    const upcoming = d.experiences.filter(e => inDv(c.dv, e.division) && e.status === 'published' && e.endDate >= t).sort((a, b) => a.startDate.localeCompare(b.startDate)).map(rowFor)
    const past = d.experiences.filter(e => inDv(c.dv, e.division) && e.status !== 'cancelled' && e.status !== 'draft' && e.endDate < t && e.endDate >= c.p.from && e.startDate <= c.p.to).map(rowFor)
    return { upcoming, past }
  }, [c.p.from, c.p.to, c.dv])
  const cap = data.upcoming.reduce((a, r) => a + r.e.capacity, 0), taken = data.upcoming.reduce((a, r) => a + r.taken, 0)
  const retreats = data.upcoming.filter(r => r.e.type === 'retreat')
  const rows = (): Row[] => [['Experience', 'Division', 'Type', 'Start', 'End', 'Capacity', 'Confirmed', 'Awaiting payment', 'Waitlisted', 'Open applications', 'Occupancy'], ...data.upcoming.map(r => [r.e.title, r.e.division, r.e.type, r.e.startDate, r.e.endDate, r.e.capacity, r.confirmed, r.pending, r.waitlist, r.openApps, r.e.capacity ? (r.taken / r.e.capacity).toFixed(2) : ''])]
  const cols: Column<typeof data.upcoming[number]>[] = [
    { key: 'e', header: 'Experience', render: r => <div style={{ minWidth: 0 }}><span className="row gap4"><DivDot id={r.e.division} /><span className="strong ellipsis">{r.e.title}</span></span><span className="xs faint row gap8">{fmtRange(r.e.startDate, r.e.endDate)}<Verified v={r.e.verification} compact /></span></div>, sort: r => r.e.startDate },
    { key: 't', header: 'Type', render: r => <span className="muted">{r.e.type}</span>, hideBelow: 900 },
    { key: 'cap', header: 'Places', render: r => <div style={{ width: 130 }}><Capacity taken={r.taken} capacity={r.e.capacity} /></div>, sort: r => r.e.capacity ? r.taken / r.e.capacity : 0 },
    { key: 'c', header: 'Confirmed', num: true, render: r => fmtNum(r.confirmed) },
    { key: 'p', header: 'Awaiting payment', num: true, render: r => r.pending ? <Badge tone="warn" plain>{r.pending}</Badge> : <span className="faint">0</span> },
    { key: 'w', header: 'Waitlisted', num: true, render: r => fmtNum(r.waitlist) },
    { key: 'o', header: 'Open applications', num: true, render: r => fmtNum(r.openApps) },
  ]
  return <Report c={c} id="occupancy" title="Retreat occupancy and upcoming capacity" sub="Published experiences that have not ended. Places count participants (confirmed or awaiting payment) for application retreats, and registrations for open events." rows={rows}>
    <div className="stats">
      <Stat label="Upcoming experiences" value={fmtNum(data.upcoming.length)} hint={`${retreats.length} retreats`} />
      <Stat label="Places" value={fmtNum(cap)} hint={`${fmtNum(cap - taken)} still open`} />
      <Stat label="Places taken" value={fmtNum(taken)} hint={cap ? `${pct(taken, cap)} occupancy` : undefined} />
      <Stat label="On waitlists" value={fmtNum(data.upcoming.reduce((a, r) => a + r.waitlist, 0))} />
    </div>
    <Panel title="Upcoming capacity" tight>
      <DataTable rows={data.upcoming} columns={cols} rowKey={r => r.e.id} dense onRowClick={r => navigate(`/experiences/${r.e.id}`)} empty={<Empty icon="compass" title="Nothing published and upcoming" />}
        mobileCard={r => <><div className="strong">{r.e.title}</div><div className="xs faint">{fmtRange(r.e.startDate, r.e.endDate)}</div><div className="mt8"><Capacity taken={r.taken} capacity={r.e.capacity} /></div></>} />
    </Panel>
    <Panel title="Ended in this period" sub="Attendance recorded against capacity" tight>
      {!data.past.length ? <div className="panel-b faint small">No experiences ended in this period.</div> :
        <div className="divide">{data.past.map(r => <A key={r.e.id} to={`/experiences/${r.e.id}`} className="list-row"><DivDot id={r.e.division} /><span className="grow strong ellipsis">{r.e.title}</span><span className="xs faint">{fmtRange(r.e.startDate, r.e.endDate)}</span><span className="xs muted tnum" style={{ whiteSpace: 'nowrap' }}>{r.attended ? `${r.attended} attended` : `${r.confirmed} registered`} of {r.e.capacity}</span><span style={{ width: 90 }}><Capacity compact taken={r.attended || r.confirmed} capacity={r.e.capacity} /></span></A>)}</div>}
    </Panel>
  </Report>
}

// ------------------------------------------------------------ 6. training
function TrainingReport({ c }: { c: Ctx }) {
  const data = useDB(d => {
    const now = new Date().toISOString()
    const ses = (p: Period) => d.sessions.filter(s => (s.kind === 'training' || s.kind === 'consultation') && s.status === 'scheduled' && inP(s.start, p))
    const cur = ses(c.p), prev = ses(c.prev)
    const held = cur.filter(s => s.start < now)
    const keys = bucketKeys(c.p, c.bucket)
    const series = keys.map(k => ({ k, training: cur.filter(s => s.kind === 'training' && keyOf(dateInTz(s.start), c.bucket) === k).length, consult: cur.filter(s => s.kind === 'consultation' && keyOf(dateInTz(s.start), c.bucket) === k).length }))
    const stages = (['enquiry', 'consultation', 'onboarding', 'active', 'paused', 'completed'] as const).map(s => ({ s, n: d.coachingClients.filter(x => x.stage === s).length }))
    const pay = (['current', 'due', 'overdue'] as const).map(s => ({ s, n: d.coachingClients.filter(x => x.paymentStatus === s && x.stage === 'active').length }))
    const progs = d.programmes.map(pg => ({ pg, active: d.coachingClients.filter(x => x.programmeId === pg.id && x.stage === 'active').length, total: d.coachingClients.filter(x => x.programmeId === pg.id).length }))
    const att = d.attendance.filter(a => held.some(s => s.id === a.sessionId)).length
    return { cur, prev, held, series, stages, pay, progs, att, active: stages.find(s => s.s === 'active')!.n }
  }, [c.p.from, c.p.to, c.bucket])
  if (!inDv(c.dv, 'strength')) return <NotInDivision name="Sahra & Strength" />
  const rows = (): Row[] => [['Stage', 'Clients'], ...data.stages.map(s => [s.s, s.n]), [], ['Programme', 'Active clients', 'All clients'], ...data.progs.map(p => [p.pg.name, p.active, p.total]), [], ['Bucket', 'Training sessions', 'Consultations'], ...data.series.map(s => [s.k, s.training, s.consult])]
  return <Report c={c} id="training" title="Training activity" sub="Personal training and coaching for Sahra & Strength" rows={rows}>
    <div className="stats">
      <Stat label="Coaching sessions" tone="strength" value={fmtNum(data.cur.length)} delta={chg(c, data.cur.length, data.prev.length)} hint={prevHint(c, data.prev.length) ?? `${data.held.length} held so far`} to="/calendar" />
      <Stat label="Active clients" value={fmtNum(data.active)} to="/strength?tab=coaching" />
      <Stat label="Check-ins at sessions" value={fmtNum(data.att)} />
      <Stat label="Payments due or overdue" value={fmtNum(data.pay.filter(p => p.s !== 'current').reduce((a, p) => a + p.n, 0))} hint="Active clients" />
    </div>
    <div className="grid g-main-l">
      <Panel title="Sessions over time" sub={`Scheduled training and consultations by ${c.bucket}`}>
        <BarChart labels={data.series.map(s => s.k)} axisLabels={i => bucketLabel(data.series[i].k, c.bucket)} height={190} fmt={n => fmtNum(Math.round(n))}
          series={[{ key: 't', label: 'Training', color: DIV_COLORS.strength, values: data.series.map(s => s.training) }, { key: 'c', label: 'Consultations', color: 'var(--gold)', values: data.series.map(s => s.consult) }]} />
        <div className="mt8"><Legend series={[{ label: 'Training', color: DIV_COLORS.strength }, { label: 'Consultations', color: 'var(--gold)' }]} /></div>
      </Panel>
      <Panel title="Clients by stage" sub="Click a stage to open those clients">
        <HBars rows={data.stages.map(s => ({ label: <Status value={s.s} />, value: s.n, color: DIV_COLORS.strength, onClick: () => navigate(`/strength?tab=coaching&stage=${s.s}`) }))} />
      </Panel>
    </div>
    <Panel title="By programme" tight>
      <div className="divide">{data.progs.map(p => <A key={p.pg.id} to={`/strength?tab=coaching&programme=${p.pg.id}`} className="list-row"><span className="grow strong ellipsis">{p.pg.name}</span>{!p.pg.confirmed && <Badge plain>Demo programme</Badge>}<span className="small muted tnum">{p.active} active · {p.total} total</span></A>)}</div>
    </Panel>
  </Report>
}

// ------------------------------------------------------------ 7. class passes
function ClassesReport({ c }: { c: Ctx }) {
  const weeks = Math.max(4, Math.min(26, Math.ceil((diffDays(c.p.to, c.p.from) + 1) / 7)))
  const data = useDB(d => ({
    util: analytics.passUtilisation(d), fajr: analytics.attendanceByWeek('fajr', weeks, d),
    sold: d.passes.filter(x => inP(x.purchasedAt, c.p)).length, soldPrev: d.passes.filter(x => inP(x.purchasedAt, c.prev)).length,
    active: d.passes.filter(x => x.status === 'active' && (!x.expiresAt || x.expiresAt > new Date().toISOString())).length,
  }), [c.p.from, c.p.to, weeks])
  if (!inDv(c.dv, 'strength')) return <NotInDivision name="Sahra & Strength" />
  const total = data.fajr.reduce((a, w) => a + w.value, 0), sessions = data.fajr.reduce((a, w) => a + w.sessions, 0)
  const rows = (): Row[] => [['Pass type', 'Sold', 'Credits used', 'Credits available', 'Utilisation'], ...data.util.map(u => [u.name, u.sold, u.used, u.rate === null ? 'Unlimited' : u.avail, u.rate === null ? '' : u.rate.toFixed(2)]), [], ['Week starting', 'Fajr sessions', 'Check-ins', 'Average per session'], ...data.fajr.map(w => [w.key, w.sessions, w.value, w.sessions ? (w.value / w.sessions).toFixed(1) : ''])]
  return <Report c={c} id="classes" title="Class pass utilisation and Fajr attendance" sub="Fajr Move Club passes and check-ins" rows={rows}>
    <div className="stats">
      <Stat label="Active passes" tone="strength" value={fmtNum(data.active)} to="/strength?tab=passes" />
      <Stat label="Passes sold" value={fmtNum(data.sold)} delta={chg(c, data.sold, data.soldPrev)} hint={prevHint(c, data.soldPrev) ?? c.p.label} />
      <Stat label={`Fajr check-ins, last ${weeks} weeks`} value={fmtNum(total)} hint={`${sessions} sessions held`} />
      <Stat label="Average per session" value={sessions ? (total / sessions).toFixed(1) : '—'} />
    </div>
    <div className="grid g-main-l">
      <Panel title="Fajr attendance by week" sub={`Check-ins at sessions already held, last ${weeks} weeks`}>
        <BarChart labels={data.fajr.map(w => w.key)} axisLabels={i => fmtDate(data.fajr[i].key, { year: false })} height={200} fmt={n => fmtNum(Math.round(n))} stacked={false}
          series={[{ key: 'a', label: 'Check-ins', color: DIV_COLORS.strength, values: data.fajr.map(w => w.value) }, { key: 's', label: 'Sessions', color: 'var(--surface-3)', values: data.fajr.map(w => w.sessions) }]} />
        <div className="mt8"><Legend series={[{ label: 'Check-ins', color: DIV_COLORS.strength }, { label: 'Sessions held', color: 'var(--surface-3)' }]} /></div>
      </Panel>
      <Panel title="Credits used by pass type" sub="Unlimited passes have no utilisation rate">
        <HBars rows={data.util.filter(u => u.rate !== null).map(u => ({ label: u.name, value: Math.round((u.rate ?? 0) * 100), color: DIV_COLORS.strength, note: `${u.used}/${u.avail}` }))} fmt={n => `${n}%`} max={100} />
      </Panel>
    </div>
    <Panel title="Pass types" tight>
      <DataTable rows={data.util} rowKey={u => u.name} dense onRowClick={() => navigate('/strength?tab=passes')} columns={[
        { key: 'n', header: 'Pass type', render: u => <span className="strong">{u.name}</span> },
        { key: 's', header: 'Sold', num: true, render: u => fmtNum(u.sold), sort: u => u.sold },
        { key: 'u', header: 'Credits used', num: true, render: u => fmtNum(u.used), sort: u => u.used },
        { key: 'a', header: 'Credits available', num: true, render: u => u.rate === null ? <span className="faint">Unlimited</span> : fmtNum(u.avail) },
        { key: 'r', header: 'Utilisation', num: true, render: u => u.rate === null ? <span className="faint">—</span> : fmtPct(u.rate), sort: u => u.rate ?? -1 },
      ]} />
    </Panel>
  </Report>
}

// ------------------------------------------------------------ 8. football
function FootballReport({ c }: { c: Ctx }) {
  const weeks = Math.max(4, Math.min(26, Math.ceil((diffDays(c.p.to, c.p.from) + 1) / 7)))
  const data = useDB(d => {
    const m = d.footballMembers
    const group = <K extends string>(f: (x: typeof m[number]) => K) => { const map = new Map<K, number>(); m.forEach(x => map.set(f(x), (map.get(f(x)) ?? 0) + 1)); return [...map.entries()].sort((a, b) => b[1] - a[1]) }
    return { att: analytics.attendanceByWeek('football', weeks, d), status: group(x => x.status), type: group(x => x.membershipType), groups: group(x => x.group), joined: m.filter(x => inP(x.joinedAt, c.p)).length, joinedPrev: m.filter(x => inP(x.joinedAt, c.prev)).length, active: m.filter(x => x.status === 'active').length, renewals: m.filter(x => x.renewalDue && x.renewalDue >= today() && x.renewalDue <= addDays(today(), 30)).length }
  }, [c.p.from, c.p.to, weeks])
  if (!inDv(c.dv, 'strikers')) return <NotInDivision name="Soul Strikers FC" />
  const total = data.att.reduce((a, w) => a + w.value, 0), sessions = data.att.reduce((a, w) => a + w.sessions, 0)
  const rows = (): Row[] => [['Week starting', 'Sessions', 'Attendance', 'Average'], ...data.att.map(w => [w.key, w.sessions, w.value, w.sessions ? (w.value / w.sessions).toFixed(1) : '']), [], ['Member status', 'Members'], ...data.status, [], ['Group', 'Members'], ...data.groups]
  return <Report c={c} id="football" title="Football attendance" sub={<>Soul Strikers FC <Badge plain>Unconfirmed offering</Badge></>} rows={rows}>
    <div className="stats">
      <Stat label="Active members" tone="strikers" value={fmtNum(data.active)} to="/football" />
      <Stat label="New members" value={fmtNum(data.joined)} delta={chg(c, data.joined, data.joinedPrev)} hint={prevHint(c, data.joinedPrev) ?? c.p.label} />
      <Stat label={`Attendance, last ${weeks} weeks`} value={fmtNum(total)} hint={`${sessions} sessions`} />
      <Stat label="Renewals due in 30 days" value={fmtNum(data.renewals)} />
    </div>
    <div className="grid g-main-l">
      <Panel title="Attendance by week" sub="Sessions already held">
        <BarChart labels={data.att.map(w => w.key)} axisLabels={i => fmtDate(data.att[i].key, { year: false })} height={200} stacked={false} fmt={n => fmtNum(Math.round(n))}
          series={[{ key: 'a', label: 'Attendance', color: DIV_COLORS.strikers, values: data.att.map(w => w.value) }, { key: 's', label: 'Sessions', color: 'var(--surface-3)', values: data.att.map(w => w.sessions) }]} />
      </Panel>
      <Panel title="Members">
        <div className="eyebrow mb8">By status</div>
        <HBars rows={data.status.map(([s, n]) => ({ label: <Status value={s} />, value: n, color: DIV_COLORS.strikers, onClick: () => navigate(`/football?status=${s}`) }))} />
        <div className="eyebrow mt16 mb8">By membership</div>
        <HBars rows={data.type.map(([s, n]) => ({ label: s.charAt(0).toUpperCase() + s.slice(1), value: n, color: DIV_COLORS.strikers }))} />
        <div className="eyebrow mt16 mb8">By group</div>
        <HBars rows={data.groups.map(([s, n]) => ({ label: s, value: n, color: DIV_COLORS.strikers }))} />
      </Panel>
    </div>
  </Report>
}

// ------------------------------------------------------------ 9. resource orders
function OrdersReport({ c }: { c: Ctx }) {
  const data = useDB(d => {
    const cur = d.orders.filter(o => inP(o.at, c.p)), prev = d.orders.filter(o => inP(o.at, c.prev))
    const byRes = d.resources.map(r => {
      const items = cur.filter(o => o.status !== 'refunded').flatMap(o => o.items.filter(i => i.resourceId === r.id).map(i => i.price))
      return { r, orders: cur.filter(o => o.items.some(i => i.resourceId === r.id)).length, revenue: byCurrency(items), entitled: d.entitlements.filter(e => e.resourceId === r.id && !e.revokedAt).length }
    }).sort((a, b) => b.orders - a.orders || b.entitled - a.entitled)
    const keys = bucketKeys(c.p, c.bucket)
    return { cur, prev, byRes, series: keys.map(k => ({ k, n: cur.filter(o => keyOf(dateInTz(o.at), c.bucket) === k).length })), rc: d.settings.reportingCurrency, rev: byCurrency(cur.filter(o => o.status === 'paid').map(o => o.total)), granted: d.entitlements.filter(e => inP(e.grantedAt, c.p)).length }
  }, [c.p.from, c.p.to, c.bucket])
  if (!inDv(c.dv, 'academy')) return <NotInDivision name="Sahra Academy" />
  const rows = (): Row[] => [['Resource', 'Status', 'Orders in period', 'Revenue by currency', 'Active entitlements'], ...data.byRes.map(x => [x.r.title, x.r.status, x.orders, listMoney(x.revenue), x.entitled]), [], ['Bucket', 'Orders'], ...data.series.map(s => [s.k, s.n])]
  return <Report c={c} id="orders" title="Resource orders" sub={<>Sahra Academy digital resources <Badge plain>Unconfirmed offering</Badge></>} rows={rows} actions={<Simulated>Simulated orders</Simulated>}>
    <div className="stats">
      <Stat label="Orders" tone="academy" value={fmtNum(data.cur.length)} delta={chg(c, data.cur.length, data.prev.length)} hint={prevHint(c, data.prev.length) ?? c.p.label} to="/academy?tab=orders" />
      <Stat label="Paid revenue" value={<span style={{ fontSize: 15 }}>{listMoney(data.rev)}</span>} hint="Original currencies" />
      <Stat label="Refunded orders" value={fmtNum(data.cur.filter(o => o.status === 'refunded').length)} />
      <Stat label="Access granted" value={fmtNum(data.granted)} hint="Entitlements in period" />
    </div>
    <div className="grid g-main-l">
      <Panel title="Orders over time" sub={`By ${c.bucket}`}>
        {!data.cur.length ? <Empty icon="book" title="No orders in this period" body="Try a longer period." /> :
          <BarChart labels={data.series.map(s => s.k)} axisLabels={i => bucketLabel(data.series[i].k, c.bucket)} height={190} fmt={n => fmtNum(Math.round(n))} series={[{ key: 'o', label: 'Orders', color: DIV_COLORS.academy, values: data.series.map(s => s.n) }]} />}
      </Panel>
      <Panel title="Order status">
        <HBars rows={(['paid', 'pending', 'refunded'] as const).map(s => ({ label: <Status value={s} />, value: data.cur.filter(o => o.status === s).length, color: DIV_COLORS.academy }))} />
      </Panel>
    </div>
    <Panel title="By resource" tight>
      <DataTable rows={data.byRes} rowKey={x => x.r.id} dense onRowClick={x => navigate(`/academy?resource=${x.r.id}`)} columns={[
        { key: 't', header: 'Resource', render: x => <span className="strong">{x.r.title}</span>, sort: x => x.r.title },
        { key: 's', header: 'Status', render: x => <Status value={x.r.status} /> },
        { key: 'o', header: 'Orders', num: true, render: x => fmtNum(x.orders), sort: x => x.orders },
        { key: 'rv', header: 'Revenue', num: true, render: x => listMoney(x.revenue) },
        { key: 'e', header: 'Active access', num: true, render: x => fmtNum(x.entitled), sort: x => x.entitled },
      ]} mobileCard={x => <><div className="strong">{x.r.title}</div><div className="xs faint mt4">{x.orders} orders · {listMoney(x.revenue)} · {x.entitled} with access</div></>} />
    </Panel>
  </Report>
}

// ------------------------------------------------------------ 10. community
function CommunityReport({ c }: { c: Ctx }) {
  const months = c.p.from.slice(0, 4) === c.p.to.slice(0, 4) && diffDays(c.p.to, c.p.from) > 120 ? 12 : 6
  const data = useDB(d => {
    const list = d.contacts.filter(k => k.status === 'active' && (c.dv === 'all' || k.divisions.includes(c.dv)))
    const cur = list.filter(k => inP(k.createdAt, c.p)), prev = list.filter(k => inP(k.createdAt, c.prev))
    const src = new Map<string, number>(); cur.forEach(k => src.set(k.source, (src.get(k.source) ?? 0) + 1))
    const city = new Map<string, number>(); list.forEach(k => { const key = `${k.city}, ${k.region}`; city.set(key, (city.get(key) ?? 0) + 1) })
    return { list, cur, prev, growth: contactGrowth(d, c.dv, months), sources: [...src.entries()].sort((a, b) => b[1] - a[1]), cities: [...city.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8), members: list.filter(k => k.communityMember).length, email: list.filter(k => k.consent.marketingEmail && !k.consent.unsubscribed).length, whatsapp: list.filter(k => k.consent.whatsapp).length, newsletter: list.filter(k => k.newsletter).length }
  }, [c.p.from, c.p.to, c.dv, months])
  const q = c.dv === 'all' ? '' : `&division=${c.dv}`
  const rows = (): Row[] => [['Month', 'Total contacts', 'Added'], ...data.growth.map(g => [g.key, g.total, g.added]), [], ['Source (new in period)', 'Contacts'], ...data.sources, [], ['Consent', 'Contacts'], ['Marketing email', data.email], ['WhatsApp', data.whatsapp], ['Newsletter', data.newsletter]]
  return <Report c={c} id="community" title="Community growth" sub="Contacts, consent and where new people come from" rows={rows}>
    <div className="stats">
      <Stat label="Contacts" value={fmtNum(data.list.length)} to={`/community?x=1${q}`} />
      <Stat label="New in period" value={fmtNum(data.cur.length)} delta={chg(c, data.cur.length, data.prev.length)} hint={prevHint(c, data.prev.length)} to={`/community?since=${c.p.from}${q}`} />
      <Stat label="Community members" value={fmtNum(data.members)} hint={pct(data.members, data.list.length)} />
      <Stat label="Can receive marketing email" value={fmtNum(data.email)} hint="Opted in, not unsubscribed" />
    </div>
    <div className="grid g-main-l">
      <Panel title="Growth" sub={`Last ${months} months`}>
        <LineChart labels={data.growth.map(g => g.key)} axisLabels={i => monthName(Number(data.growth[i].key.slice(5, 7)) - 1)} height={200}
          series={[{ key: 't', label: 'Total contacts', color: 'var(--olive)', values: data.growth.map(g => g.total) }, { key: 'a', label: 'Added that month', color: 'var(--rust)', values: data.growth.map(g => g.added) }]} />
        <div className="mt8"><Legend series={[{ label: 'Total contacts', color: 'var(--olive)' }, { label: 'Added that month', color: 'var(--rust)' }]} /></div>
      </Panel>
      <Panel title="New contacts by source" sub={c.p.label}>
        {data.sources.length ? <HBars rows={data.sources.map(([s, n]) => ({ label: s, value: n, onClick: () => navigate(`/community?source=${s}${q}`) }))} /> : <div className="faint small">No new contacts in this period.</div>}
      </Panel>
    </div>
    <div className="grid g2">
      <Panel title="Consent on file" sub="Recorded preferences only">
        <HBars max={data.list.length || 1} rows={[{ label: 'Marketing email', value: data.email }, { label: 'Newsletter', value: data.newsletter }, { label: 'WhatsApp', value: data.whatsapp }]} />
      </Panel>
      <Panel title="Where contacts live" sub="Top places">
        <HBars rows={data.cities.map(([s, n]) => ({ label: s, value: n }))} />
      </Panel>
    </div>
  </Report>
}

// ------------------------------------------------------------ 11. marketing
function MarketingReport({ c }: { c: Ctx }) {
  const data = useDB(d => {
    const camps = d.campaigns.filter(x => inDv(c.dv, x.division))
    const posts = d.socialPosts.filter(x => inDv(c.dv, x.division))
    const emails = d.emailCampaigns.filter(e => c.dv === 'all' || campaignDivision(d, e.campaignId) === c.dv)
    const count = <T,>(l: T[], f: (x: T) => string) => { const m = new Map<string, number>(); l.forEach(x => m.set(f(x), (m.get(f(x)) ?? 0) + 1)); return [...m.entries()] }
    const manual = posts.filter(p => p.manualMetrics)
    return {
      camps: camps.map(x => ({ x, emails: emails.filter(e => e.campaignId === x.id).length, posts: posts.filter(p => p.campaignId === x.id).length })),
      campStatus: count(camps, x => x.status), postStatus: count(posts, x => x.status), emailStatus: count(emails, x => x.status),
      posts, emails, manualN: manual.length, reach: manual.reduce((a, p) => a + (p.manualMetrics?.reach ?? 0), 0), saves: manual.reduce((a, p) => a + (p.manualMetrics?.saves ?? 0), 0),
      previews: d.communications.filter(m => m.status === 'preview-not-sent' && inP(m.at, c.p)).length,
    }
  }, [c.p.from, c.p.to, c.dv])
  const ord = (l: [string, number][], o: string[]) => o.map(s => ({ s, n: l.find(x => x[0] === s)?.[1] ?? 0 }))
  const rows = (): Row[] => [['Campaign', 'Division', 'Status', 'Start', 'End', 'Channels', 'Emails', 'Posts'], ...data.camps.map(r => [r.x.name, r.x.division, r.x.status, r.x.start, r.x.end, r.x.channels.join(' '), r.emails, r.posts]), [], ['Social post status', 'Posts'], ...data.postStatus, [], ['Email status', 'Emails'], ...data.emailStatus]
  return <Report c={c} id="marketing" title="Marketing engagement" sub="Counts of planned and prepared work. Nothing has been sent or published." rows={rows}>
    <Callout tone="info">Opens, clicks, reach and follower numbers need a connected email platform and Instagram integration. Sahra Command does not estimate them. Where a teammate typed figures in by hand, they are shown separately and labelled.</Callout>
    <div className="stats">
      <Stat label="Campaigns" value={fmtNum(data.camps.length)} hint={`${data.camps.filter(r => r.x.status === 'active').length} active`} to="/marketing?tab=campaigns" />
      <Stat label="Emails prepared" value={fmtNum(data.emails.length)} hint={`${data.emails.filter(e => e.status === 'ready-for-review').length} awaiting approval`} to="/marketing?tab=email" />
      <Stat label="Social posts planned" value={fmtNum(data.posts.length)} hint={`${data.posts.filter(p => p.status === 'scheduled').length} scheduled (demo)`} to="/marketing?tab=social" />
      <Stat label="Message previews" value={fmtNum(data.previews)} hint="Prepared, not sent, this period" />
    </div>
    <div className="grid g3">
      <Panel title="Campaigns by status"><HBars rows={ord(data.campStatus, ['planning', 'draft', 'scheduled', 'active', 'completed']).map(r => ({ label: <Status value={r.s} />, value: r.n, onClick: () => navigate(`/marketing?tab=campaigns&status=${r.s}`) }))} /></Panel>
      <Panel title="Emails by status"><HBars rows={ord(data.emailStatus, ['draft', 'ready-for-review', 'approved', 'scheduled-demo']).map(r => ({ label: <Status value={r.s} />, value: r.n, onClick: () => navigate(`/marketing?tab=email&status=${r.s}`) }))} /></Panel>
      <Panel title="Social posts by status"><HBars rows={ord(data.postStatus, ['idea', 'draft', 'in-review', 'approved', 'scheduled', 'published']).map(r => ({ label: <Status value={r.s} />, value: r.n, onClick: () => navigate(`/marketing?tab=social&status=${r.s}`) }))} /></Panel>
    </div>
    <Panel title="Campaigns" tight sub={data.manualN ? `Hand-entered figures on ${data.manualN} posts: reach ${fmtNum(data.reach)}, saves ${fmtNum(data.saves)}. Typed in by the team, not from Instagram.` : undefined}>
      <DataTable rows={data.camps} rowKey={r => r.x.id} dense onRowClick={r => navigate(`/marketing?campaign=${r.x.id}`)} empty={<Empty icon="megaphone" title="No campaigns" />} columns={[
        { key: 'n', header: 'Campaign', render: r => <span className="row gap4"><DivDot id={r.x.division} /><span className="strong">{r.x.name}</span></span>, sort: r => r.x.name },
        { key: 's', header: 'Status', render: r => <Status value={r.x.status} /> },
        { key: 'd', header: 'Dates', render: r => <span className="muted">{fmtRange(r.x.start, r.x.end)}</span>, sort: r => r.x.start },
        { key: 'c', header: 'Channels', render: r => <span className="muted">{r.x.channels.join(', ')}</span>, hideBelow: 900 },
        { key: 'e', header: 'Emails', num: true, render: r => fmtNum(r.emails) },
        { key: 'p', header: 'Posts', num: true, render: r => fmtNum(r.posts) },
      ]} mobileCard={r => <><div className="strong">{r.x.name}</div><div className="xs faint mt4">{r.x.status} · {fmtRange(r.x.start, r.x.end)} · {r.emails} emails · {r.posts} posts</div></>} />
    </Panel>
  </Report>
}

// ------------------------------------------------------------ 12. tasks
function TasksReport({ c }: { c: Ctx }) {
  const data = useDB(d => {
    const t = today()
    const tasks = d.tasks.filter(k => inDv(c.dv, k.division))
    const stat = (list: typeof tasks, p: Period) => { const due = list.filter(k => k.dueDate && k.dueDate >= p.from && k.dueDate <= p.to); return { due: due.length, done: due.filter(k => k.status === 'done').length, completed: list.filter(k => inP(k.completedAt, p)).length } }
    const overdue = (list: typeof tasks) => list.filter(k => k.status !== 'done' && k.dueDate && k.dueDate < t).length
    const cur = stat(tasks, c.p), prev = stat(tasks, c.prev)
    const byDiv = d.divisions.filter(x => inDv(c.dv, x.id)).map(x => { const l = tasks.filter(k => k.division === x.id); return { id: x.id, label: x.name, open: l.filter(k => k.status !== 'done').length, blocked: l.filter(k => k.status === 'blocked').length, overdue: overdue(l), ...stat(l, c.p) } })
    const byUser = d.users.map(u => { const l = tasks.filter(k => k.assigneeId === u.id); return { id: u.id, label: u.name, title: u.title, open: l.filter(k => k.status !== 'done').length, blocked: l.filter(k => k.status === 'blocked').length, overdue: overdue(l), ...stat(l, c.p) } }).filter(r => r.open || r.due || r.completed)
    const org = analytics.taskCompletion(c.p, d)
    return { cur, prev, overdue: overdue(tasks), blocked: tasks.filter(k => k.status === 'blocked').length, byDiv, byUser, org, auto: tasks.filter(k => k.source === 'automation' && inP(k.createdAt, c.p)).length }
  }, [c.p.from, c.p.to, c.dv])
  type R = typeof data.byUser[number]
  const cols = (first: string, to: (r: R) => string): Column<R>[] => [
    { key: 'l', header: first, render: r => <A to={to(r)} className="strong">{r.label}</A>, sort: r => r.label },
    { key: 'o', header: 'Open', num: true, render: r => fmtNum(r.open), sort: r => r.open },
    { key: 'b', header: 'Blocked', num: true, render: r => r.blocked ? <Badge tone="bad" plain>{r.blocked}</Badge> : <span className="faint">0</span>, sort: r => r.blocked },
    { key: 'ov', header: 'Overdue', num: true, render: r => r.overdue ? <span className="down">{r.overdue}</span> : <span className="faint">0</span>, sort: r => r.overdue },
    { key: 'd', header: 'Due in period', num: true, render: r => fmtNum(r.due), sort: r => r.due },
    { key: 'c', header: 'Done of those due', num: true, render: r => r.due ? `${r.done} · ${pct(r.done, r.due)}` : <span className="faint">—</span>, sort: r => r.due ? r.done / r.due : -1 },
  ]
  const rows = (): Row[] => [['Group', 'Name', 'Open', 'Blocked', 'Overdue', 'Due in period', 'Done of those due', 'Completed in period'], ...data.byDiv.map(r => ['Division', r.label, r.open, r.blocked, r.overdue, r.due, r.done, r.completed]), ...data.byUser.map(r => ['Assignee', r.label, r.open, r.blocked, r.overdue, r.due, r.done, r.completed])]
  return <Report c={c} id="tasks" title="Operational task completion" sub="Tasks due in the period and how many are done. Overdue and blocked counts are as of today." rows={rows}>
    <div className="stats">
      <Stat label="Due in period" value={fmtNum(data.cur.due)} delta={chg(c, data.cur.due, data.prev.due)} hint={prevHint(c, data.prev.due)} />
      <Stat label="Completion rate" value={data.cur.due ? fmtPct(data.cur.done / data.cur.due) : '—'} hint={c.compare && data.prev.due ? <>Previous: {fmtPct(data.prev.done / data.prev.due)}</> : `${data.cur.done} of ${data.cur.due}`} />
      <Stat label="Overdue now" value={<span className={data.overdue ? 'down' : ''}>{fmtNum(data.overdue)}</span>} to="/operations?filter=overdue" />
      <Stat label="Blocked" value={fmtNum(data.blocked)} to="/operations?status=blocked" />
      <Stat label="Created by automations" value={fmtNum(data.auto)} hint={c.p.label} />
    </div>
    <Panel title="By division" tight><DataTable rows={data.byDiv as R[]} rowKey={r => r.id} dense columns={cols('Division', r => `/operations?division=${r.id}`)} /></Panel>
    <Panel title="By assignee" tight><DataTable rows={data.byUser} rowKey={r => r.id} dense columns={cols('Assignee', r => `/operations?assignee=${r.id}`)} empty={<Empty icon="checks" title="No assigned tasks" />}
      mobileCard={r => <><div className="strong">{r.label}</div><div className="xs faint mt4">{r.open} open · {r.overdue} overdue · {r.done} of {r.due} due done</div></>} /></Panel>
    {c.dv === 'all' && <div className="xs faint">Organisation check: {data.org.done} of {data.org.due} tasks due in the period are done; {data.org.overdue} are overdue across all divisions.</div>}
  </Report>
}

// ------------------------------------------------------------ page
export default function Analytics({ query }: PageProps) {
  const { scope } = useScope()
  const per = usePeriodQuery(query, 'quarter')
  const rawReport = query.get('report') as ReportId | null
  const report: ReportId = rawReport && REPORTS.some(r => r.id === rawReport) ? rawReport : 'overview'
  const compare = query.get('compare') === '1'
  const [division, setDivision] = useState<Scope>(scope)
  useEffect(() => { setDivision(scope) }, [scope])
  const [saved, setSaved] = useLocalState<SavedReport[]>('analytics:saved', [])
  const [saveOpen, setSaveOpen] = useState(false)
  const [manageOpen, setManageOpen] = useState(false)
  const [name, setName] = useState('')
  const divisions = useDB(d => d.divisions)
  const scopeLabel = division === 'all' ? 'All divisions' : divisions.find(x => x.id === division)?.name ?? division
  const c: Ctx = { p: per.period, prev: analytics.previous(per.period), compare, dv: division, bucket: bucketFor(per.period), scopeLabel }
  const reportLabel = (id: ReportId) => REPORTS.find(r => r.id === id)?.label ?? id

  const load = (s: SavedReport) => {
    setDivision(s.division)
    setQuery({ report: s.report === 'overview' ? undefined : s.report, period: s.period === 'quarter' ? undefined : s.period, from: s.period === 'custom' ? s.from : undefined, to: s.period === 'custom' ? s.to : undefined, compare: s.compare ? '1' : undefined })
    toast(`Loaded "${s.name}"`, { tone: 'info' })
  }
  const save = () => {
    const n = name.trim(); if (!n) return
    const s: SavedReport = { id: `rep_${Date.now().toString(36)}`, name: n, report, period: per.key, from: per.key === 'custom' ? per.period.from : undefined, to: per.key === 'custom' ? per.period.to : undefined, compare, division, savedAt: new Date().toISOString() }
    setSaved([s, ...saved.filter(x => x.name.toLowerCase() !== n.toLowerCase())]); setSaveOpen(false); setName('')
    toast(`Saved report "${n}"`)
  }
  const remove = async (s: SavedReport) => {
    if (!await confirm({ title: `Delete "${s.name}"?`, body: 'This removes the saved settings only. No data changes.', confirmLabel: 'Delete', danger: true })) return
    const before = saved
    setSaved(saved.filter(x => x.id !== s.id))
    toast(`Deleted "${s.name}"`, { action: { label: 'Undo', onClick: () => setSaved(before) } })
  }
  const describe = (s: SavedReport) => `${reportLabel(s.report)} · ${s.period === 'custom' ? `${fmtDate(s.from)} – ${fmtDate(s.to)}` : analytics.PERIOD_LABEL[s.period]} · ${s.division === 'all' ? 'All divisions' : divisions.find(x => x.id === s.division)?.short}${s.compare ? ' · compared' : ''}`

  return <>
    <Styles />
    <PageHeader title="Analytics" sub={<>Reports across the organisation · {c.p.label} ({fmtRange(c.p.from, c.p.to)}){compare ? ` vs ${fmtRange(c.prev.from, c.prev.to)}` : ''}</>}
      actions={<Menu align="end" items={[
        { header: 'Saved reports' },
        ...(saved.length ? saved.map(s => ({ label: s.name, hint: reportLabel(s.report), icon: 'star', onClick: () => load(s) })) : [{ label: <span className="faint">None saved yet</span>, disabled: true }]),
        { sep: true },
        { label: 'Save current view…', icon: 'plus', onClick: () => { setName(`${reportLabel(report)}, ${per.period.label.toLowerCase()}`); setSaveOpen(true) } },
        { label: 'Manage saved reports', icon: 'edit', onClick: () => setManageOpen(true), disabled: !saved.length },
      ]} trigger={p => <Btn size="sm" icon="star" iconRight="chevronDown" {...p}>Saved reports{saved.length ? ` (${saved.length})` : ''}</Btn>} />} />

    <div className="filters">
      <PeriodControl value={per.key} custom={per.custom} onKey={per.setKey} onCustom={per.setCustom} />
      <select className="select sm" style={{ width: 'auto' }} aria-label="Division" value={division} onChange={e => setDivision(e.target.value as Scope)}>
        <option value="all">All divisions</option>
        {divisions.map(x => <option key={x.id} value={x.id}>{x.name}{x.confirmed ? '' : ' (unconfirmed)'}</option>)}
      </select>
      <Switch checked={compare} onChange={v => setQuery({ compare: v ? '1' : undefined })} label={<span className="small">Compare with previous period</span>} />
      {division !== scope && <button className="chip" onClick={() => setDivision(scope)}>Reset to sidebar scope <Icon name="x" size={11} /></button>}
      <span className="end xs faint row gap4"><Icon name="info" size={12} />Simulated demonstration data</span>
    </div>

    <Tabs tabs={REPORTS.map(r => ({ id: r.id, label: r.label }))} value={report} onChange={id => setQuery({ report: id === 'overview' ? undefined : id })} />

    <div className="mt16" key={report + division}>
      {report === 'overview' && <OrgReport c={c} />}
      {report === 'revenue' && <RevenueReport c={c} />}
      {report === 'registrations' && <RegistrationsReport c={c} />}
      {report === 'applications' && <ApplicationsReport c={c} />}
      {report === 'occupancy' && <OccupancyReport c={c} />}
      {report === 'training' && <TrainingReport c={c} />}
      {report === 'classes' && <ClassesReport c={c} />}
      {report === 'football' && <FootballReport c={c} />}
      {report === 'orders' && <OrdersReport c={c} />}
      {report === 'community' && <CommunityReport c={c} />}
      {report === 'marketing' && <MarketingReport c={c} />}
      {report === 'tasks' && <TasksReport c={c} />}
    </div>

    <div className="ov-foot"><Icon name="info" size={13} />All figures are fictional demonstration data, calculated live from the demo records. No conclusions are drawn for you. Totals across currencies use fixed demo rates.</div>

    <Modal open={saveOpen} onClose={() => setSaveOpen(false)} title="Save report" sub="Saves the report, period, division and comparison for this browser session."
      footer={<><Btn onClick={() => setSaveOpen(false)}>Cancel</Btn><Btn variant="primary" disabled={!name.trim()} onClick={save}>Save</Btn></>}>
      <Field label="Name"><input className="input" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save() }} autoFocus /></Field>
      <div className="small muted mt12">{describe({ id: '', name, report, period: per.key, from: per.period.from, to: per.period.to, compare, division, savedAt: '' })}</div>
    </Modal>
    <Modal open={manageOpen} onClose={() => setManageOpen(false)} title="Saved reports" footer={<Btn variant="primary" onClick={() => setManageOpen(false)}>Done</Btn>}>
      {!saved.length ? <Empty icon="star" title="No saved reports" /> : <div className="divide" style={{ margin: '-4px 0' }}>{saved.map(s => <div key={s.id} className="row" style={{ padding: '9px 0' }}>
        <div className="grow" style={{ minWidth: 0 }}><div className="strong ellipsis">{s.name}</div><div className="xs faint ellipsis">{describe(s)}</div></div>
        <Btn size="xs" onClick={() => { load(s); setManageOpen(false) }}>Load</Btn>
        <Btn size="xs" variant="ghost" icon="x" title={`Delete ${s.name}`} onClick={() => remove(s)} />
      </div>)}</div>}
    </Modal>
  </>
}
