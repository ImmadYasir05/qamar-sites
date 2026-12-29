import type { ExperienceType, Money } from '@/data/types'
import { useDB } from '@/data/db'
import { fmtMoney, fmtDate, fmtRange, fmtPct, dateInTz, fullName, addMonths, startOfMonth, today, diffDays } from '@/lib/format'
import { finance } from '@/services'
import { Btn, Panel, Status, Badge, Empty, A } from '@/ui/kit'
import { ExperienceLink } from '@/ui/records'
import { BarChart, HBars, Legend, DIV_COLORS } from '@/ui/charts'
import { type Filters, PerCurrency, FxNote, exportCsv, plain, sumRc, inPeriod, filterExpenses, monthLabel, compactUsd, EXP_CATS } from './shared'

const usd = (amount: number): Money => ({ amount, currency: 'USD' })
const listStr = (l: Money[]) => l.filter(m => m.amount).map(m => `${m.currency} ${plain(m)}`).join(' + ')
const ExportBtn = ({ onClick }: { onClick: () => void }) => <Btn size="xs" icon="download" perm="finance.export" onClick={onClick}>Export CSV</Btn>

export function ReportsTab({ f }: { f: Filters }) {
  return <div className="col gap16">
    <FxNote prefix="Reports convert other currencies to USD at demo rates; original currencies are shown alongside. Operational reporting only, not certified accounts." />
    <Profitability f={f} type="retreat" title="Retreat profitability" />
    <Profitability f={f} type="event" title="Event profitability" />
    <div className="grid g2">
      <RevenueByDivision f={f} />
      <ExpenseCategories f={f} />
    </div>
    <MonthlyRevenue f={f} />
    <div className="grid g2">
      <OutstandingBalances f={f} />
      <RefundActivity f={f} />
    </div>
    <Discounts />
  </div>
}

function Profitability({ f, type, title }: { f: Filters; type: ExperienceType; title: string }) {
  const rows = useDB(d => d.experiences.filter(e => e.type === type && (f.div === 'all' || e.division === f.div) && (!f.exp || e.id === f.exp)).map(e => {
    const x = finance.experienceFinance(e.id, d)
    const hasInvoices = x.billed.length > 0
    const basis = hasInvoices ? x.billedRc : x.received
    const margin = basis.amount - x.costForecast.amount
    return { e, x, basis, hasInvoices, margin, pct: basis.amount > 0 ? margin / basis.amount : null }
  }).filter(r => r.x.hasData || r.hasInvoices).sort((a, b) => b.e.startDate.localeCompare(a.e.startDate)), [f.div, f.exp, type])
  const exportIt = () => exportCsv(`sahra-${type}-profitability`, [['Experience', 'Dates', 'Status', 'Billed (original)', 'Received USD', 'Outstanding (original)', 'Costs actual USD', 'Costs actual + forecast USD', 'Revenue basis', 'Projected margin USD', 'Margin %'],
    ...rows.map(r => [r.e.title, `${r.e.startDate} to ${r.e.endDate}`, r.e.status, listStr(r.x.billed), plain(r.x.received), listStr(r.x.outstanding), plain(r.x.costActual), plain(r.x.costForecast), r.hasInvoices ? 'invoiced' : 'received', plain(usd(r.margin)), r.pct === null ? '' : (r.pct * 100).toFixed(1)])])
  return <Panel title={title} sub="Per experience · USD at demo rates · margin = invoiced (or received where nothing was invoiced) less actual and forecast costs" actions={<ExportBtn onClick={exportIt} />} tight>
    {rows.length ? <div className="fin-scroll"><table className="fin-tbl">
      <thead><tr><th>{type === 'retreat' ? 'Retreat' : 'Event'}</th><th>Status</th><th className="num">Billed</th><th className="num">Received</th><th className="num">Outstanding</th><th className="num">Costs actual</th><th className="num">Costs planned</th><th className="num">Projected margin</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.e.id}>
        <td style={{ minWidth: 200 }}><ExperienceLink id={r.e.id} /><div className="fin-sub">{fmtRange(r.e.startDate, r.e.endDate)} · {r.e.destination}</div></td>
        <td><Status value={r.e.status} /></td>
        <td className="num"><PerCurrency list={r.x.billed} /></td>
        <td className="num">{fmtMoney(r.x.received, { noCents: true })}{r.x.receivedByCurrency.some(m => m.currency !== 'USD') && <div className="fin-sub"><PerCurrency list={r.x.receivedByCurrency} /></div>}</td>
        <td className="num"><PerCurrency list={r.x.outstanding} /></td>
        <td className="num">{r.x.costForecast.amount ? fmtMoney(r.x.costActual, { noCents: true }) : <span className="faint">—</span>}</td>
        <td className="num">{r.x.costForecast.amount ? <>{fmtMoney(r.x.costForecast, { noCents: true })}<div className="fin-sub">{r.x.cats.length} {r.x.cats.length === 1 ? 'category' : 'categories'}</div></> : <span className="faint" title="No costs recorded for this experience">Not recorded</span>}</td>
        <td className="num"><span className="strong" style={{ color: r.margin < 0 ? 'var(--bad)' : undefined }}>{fmtMoney(usd(r.margin), { noCents: true })}</span>{r.pct !== null && <div className="fin-sub">{r.x.costForecast.amount ? `${fmtPct(r.pct)} · on ${r.hasInvoices ? 'invoiced' : 'received'}` : 'costs not recorded'}</div>}</td>
      </tr>)}</tbody>
    </table></div> : <Empty icon="chart" title={`No ${type} finance in this view`} body="Link payments, invoices or expenses to an experience to see it here." />}
  </Panel>
}

function RevenueByDivision({ f }: { f: Filters }) {
  const rows = useDB(d => finance.revenueByDivision(f.period, d).filter(r => f.div === 'all' || r.division === f.div), [f.period.from, f.period.to, f.div])
  const total = rows.reduce((a, r) => a + r.reporting.amount, 0)
  const exportIt = () => exportCsv('sahra-revenue-by-division', [['Division', 'Payments', 'Original currencies', 'USD at demo rates', 'Share %'], ...rows.map(r => [r.name, r.count, listStr(r.byCurrency), plain(r.reporting), total ? (r.reporting.amount / total * 100).toFixed(1) : '0'])])
  return <Panel title="Revenue by division" sub={`${f.period.label} · net of simulated refunds`} actions={<ExportBtn onClick={exportIt} />}>
    <HBars rows={rows.map(r => ({ label: r.name, value: r.reporting.amount, color: DIV_COLORS[r.division], note: total ? fmtPct(r.reporting.amount / total) : undefined }))} fmt={n => fmtMoney(usd(n), { noCents: true })} />
    <table className="fin-tbl mt12"><thead><tr><th>Division</th><th className="num">Payments</th><th className="num">Original currency</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.division}><td>{r.name}</td><td className="num">{r.count}</td><td className="num"><PerCurrency list={r.byCurrency} /></td></tr>)}</tbody>
      <tfoot><tr><td>Total (USD, demo rates)</td><td className="num">{rows.reduce((a, r) => a + r.count, 0)}</td><td className="num">{fmtMoney(usd(total))}</td></tr></tfoot></table>
  </Panel>
}

function ExpenseCategories({ f }: { f: Filters }) {
  const rows = useDB(d => {
    const list = filterExpenses(d, { ...f, cat: undefined })
    return EXP_CATS.map(c => { const l = list.filter(e => e.category === c); return { c, actual: sumRc(l.filter(e => e.status === 'actual').map(e => e.amount), d).amount, forecast: sumRc(l.filter(e => e.status === 'forecast').map(e => e.amount), d).amount, orig: l.map(e => e.amount), n: l.length } }).filter(r => r.n).sort((a, b) => (b.actual + b.forecast) - (a.actual + a.forecast))
  }, [f.key])
  const exportIt = () => exportCsv('sahra-expense-categories', [['Category', 'Lines', 'Original currencies', 'Actual USD', 'Forecast USD', 'Total USD'], ...rows.map(r => [finance.CATEGORY_LABEL[r.c], r.n, listStr(r.orig), plain(usd(r.actual)), plain(usd(r.forecast)), plain(usd(r.actual + r.forecast))])])
  return <Panel title="Expense categories" sub={`${f.period.label}${f.est ? ` · ${f.est} only` : ' · actual and forecast'} · USD at demo rates`} actions={<ExportBtn onClick={exportIt} />}>
    {rows.length ? <><HBars rows={rows.map(r => ({ label: finance.CATEGORY_LABEL[r.c], value: r.actual + r.forecast, color: 'var(--rust)', note: r.forecast ? `${compactUsd(r.forecast)} fc` : undefined }))} fmt={n => compactUsd(n)} />
      <div className="xs faint mt8">“fc” is the forecast portion still to be incurred.</div></> : <Empty icon="chart" title="No expenses in this view" />}
  </Panel>
}

function MonthlyRevenue({ f }: { f: Filters }) {
  const from = addMonths(startOfMonth(today()), -11)
  const series = useDB(d => finance.revenueSeries(from, today(), 'month', f.div, d), [from, f.div])
  const divisions = useDB(d => d.divisions.filter(x => f.div === 'all' || x.id === f.div))
  const s = divisions.map(dv => ({ key: dv.id, label: dv.name, color: DIV_COLORS[dv.id], values: series.map(r => r[dv.id]) }))
  const totals = series.map(r => divisions.reduce((a, dv) => a + r[dv.id], 0))
  const exportIt = () => exportCsv('sahra-monthly-revenue', [['Month', ...divisions.map(d => `${d.name} USD`), 'Total USD'], ...series.map((r, i) => [r.key, ...divisions.map(dv => plain(usd(r[dv.id]))), plain(usd(totals[i]))])])
  return <Panel title="Monthly revenue" sub="Last 12 months · by division · net of simulated refunds · USD at demo rates" actions={<span className="row gap12"><Legend series={s} /><ExportBtn onClick={exportIt} /></span>}>
    <BarChart labels={series.map(r => r.key)} series={s} fmt={compactUsd} axisLabels={i => monthLabel(series[i].key, true)} height={200} />
    <div className="fin-scroll mt8"><table className="fin-tbl"><thead><tr><th>Month</th>{series.map(r => <th key={r.key} className="num">{monthLabel(r.key)}</th>)}</tr></thead>
      <tbody><tr><td className="muted">Total</td>{totals.map((t, i) => <td key={i} className="num">{compactUsd(t)}</td>)}</tr></tbody></table></div>
  </Panel>
}

function OutstandingBalances({ f }: { f: Filters }) {
  const rows = useDB(d => {
    const list = finance.outstanding(d).filter(o => (f.div === 'all' || o.invoice.division === f.div) && (!f.exp || o.invoice.experienceId === f.exp) && (!f.contact || o.contactId === f.contact))
    const map = new Map<string, { contactId: string; name: string; bal: Money[]; overdue: number; next: string; n: number }>()
    for (const o of list) {
      const r = map.get(o.contactId) ?? { contactId: o.contactId, name: fullName(d.contacts.find(c => c.id === o.contactId)), bal: [], overdue: 0, next: o.nextDue ?? '', n: 0 }
      r.bal.push({ amount: o.balance, currency: o.invoice.currency }); r.n++; if (o.status === 'overdue') r.overdue++; if ((o.nextDue ?? '') < r.next) r.next = o.nextDue ?? ''
      map.set(o.contactId, r)
    }
    return [...map.values()].map(r => ({ ...r, rc: sumRc(r.bal, d).amount })).sort((a, b) => b.rc - a.rc)
  }, [f.key])
  const exportIt = () => exportCsv('sahra-outstanding-balances', [['Customer', 'Invoices', 'Balance (original)', 'USD at demo rates', 'Next due', 'Overdue invoices'], ...rows.map(r => [r.name, r.n, listStr(r.bal), plain(usd(r.rc)), r.next, r.overdue])])
  return <Panel title="Outstanding customer balances" sub="Issued invoices with a balance" actions={<ExportBtn onClick={exportIt} />} tight>
    {rows.length ? <div className="fin-scroll" style={{ maxHeight: 340, overflowY: 'auto' }}><table className="fin-tbl"><thead><tr><th>Customer</th><th>Next due</th><th className="num">Balance</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.contactId}><td><A to={`/finance?tab=outstanding&contact=${r.contactId}`}>{r.name}</A>{r.overdue > 0 && <> <Badge tone="bad">{r.overdue} overdue</Badge></>}</td><td className="tnum">{r.next ? (r.next < today() ? <span style={{ color: 'var(--bad)' }}>{diffDays(today(), r.next)}d overdue</span> : fmtDate(r.next)) : '—'}</td><td className="num"><PerCurrency list={r.bal} /></td></tr>)}</tbody></table></div>
      : <Empty icon="checkCircle" title="No outstanding balances" />}
  </Panel>
}

function RefundActivity({ f }: { f: Filters }) {
  const rows = useDB(d => {
    const list = d.refunds.filter(r => inPeriod(dateInTz(r.at), f.period)).map(r => ({ r, p: d.payments.find(p => p.id === r.paymentId) })).filter(x => x.p && (f.div === 'all' || x.p.division === f.div) && (!f.exp || x.p.experienceId === f.exp))
    const map = new Map<string, Money[]>()
    for (const x of list) { const k = dateInTz(x.r.at).slice(0, 7); map.set(k, [...(map.get(k) ?? []), x.r.amount]) }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([k, l]) => ({ k, l, n: l.length, rc: sumRc(l, d).amount, reasons: list.filter(x => dateInTz(x.r.at).slice(0, 7) === k).map(x => x.r.reason) }))
  }, [f.key])
  const exportIt = () => exportCsv('sahra-refund-activity', [['Month', 'Refunds', 'Original currencies', 'USD at demo rates', 'Reasons'], ...rows.map(r => [r.k, r.n, listStr(r.l), plain(usd(r.rc)), r.reasons.join('; ')])])
  return <Panel title="Refund activity" sub={`${f.period.label} · simulated refunds by month`} actions={<ExportBtn onClick={exportIt} />} tight>
    {rows.length ? <table className="fin-tbl"><thead><tr><th>Month</th><th className="num">Refunds</th><th className="num">Amount</th><th className="num">USD</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.k}><td>{monthLabel(r.k, true)}<div className="fin-sub" style={{ maxWidth: 220 }}>{r.reasons.join(' · ')}</div></td><td className="num">{r.n}</td><td className="num"><PerCurrency list={r.l} /></td><td className="num">{fmtMoney(usd(r.rc))}</td></tr>)}</tbody></table>
      : <Empty icon="undo" title="No refunds in this period" />}
  </Panel>
}

function Discounts() {
  const rows = useDB(d => d.discounts)
  const exportIt = () => exportCsv('sahra-discounts', [['Code', 'Description', 'Value', 'Active', 'Uses'], ...rows.map(x => [x.code, x.description, x.pct !== undefined ? `${x.pct}%` : x.fixed ? `${x.fixed.currency} ${plain(x.fixed)}` : '', x.active ? 'yes' : 'no', x.uses])])
  return <Panel title="Discount codes" sub="Codes available to the invoice builder · usage counts are demo figures" actions={<ExportBtn onClick={exportIt} />} tight>
    <table className="fin-tbl"><thead><tr><th>Code</th><th>Description</th><th className="num">Value</th><th className="num">Uses</th><th>State</th></tr></thead>
      <tbody>{rows.map(x => <tr key={x.id}><td className="mono strong">{x.code}</td><td className="muted">{x.description}</td><td className="num">{x.pct !== undefined ? `${x.pct}%` : x.fixed ? fmtMoney(x.fixed) : '—'}</td><td className="num">{x.uses}</td><td>{x.active ? <Badge tone="ok">Active</Badge> : <Badge>Inactive</Badge>}</td></tr>)}</tbody></table>
  </Panel>
}

