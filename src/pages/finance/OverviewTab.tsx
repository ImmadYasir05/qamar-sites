import type { DivisionId, Money } from '@/data/types'
import { useDB } from '@/data/db'
import { fmtMoney, fmtPct, dateInTz, diffDays, addDays, today, fmtDate } from '@/lib/format'
import { finance } from '@/services'
import { Panel, Stat, A } from '@/ui/kit'
import { BarChart, HBars, Legend, DIV_COLORS } from '@/ui/charts'
import { type Filters, filterPayments, filterExpenses, sumRc, PerCurrency, Converted, FxNote, mixed, monthKeys, monthLabel, compactUsd, inPeriod, toRc } from './shared'

export function OverviewTab({ f }: { f: Filters }) {
  const data = useDB(d => {
    const pays = filterPayments(d, f, { ignoreStatus: true }).filter(p => !f.contact || p.contactId === f.contact)
    const net = pays.map(p => finance.netPayment(p, d))
    const deposits = pays.filter(p => p.kind === 'deposit').map(p => finance.netPayment(p, d))
    const refunds = d.refunds.filter(r => inPeriod(dateInTz(r.at), f.period)).filter(r => { const p = d.payments.find(x => x.id === r.paymentId); return p && (f.div === 'all' || p.division === f.div) && (!f.exp || p.experienceId === f.exp) && (!f.contact || p.contactId === f.contact) })
    const out = finance.outstanding(d).filter(o => (f.div === 'all' || o.invoice.division === f.div) && (!f.exp || o.invoice.experienceId === f.exp) && (!f.contact || o.contactId === f.contact))
    const outMoney = out.map(o => ({ amount: o.balance, currency: o.invoice.currency }))
    const exps = filterExpenses(d, { ...f, cat: undefined, est: undefined })
    const actual = exps.filter(e => e.status === 'actual').map(e => e.amount), fc = exps.filter(e => e.status === 'forecast').map(e => e.amount)
    return {
      net, received: sumRc(net, d), count: pays.filter(p => p.status === 'succeeded' || p.status === 'partially-refunded').length,
      deposits, depositsRc: sumRc(deposits, d), refunds: refunds.map(r => r.amount), refundsRc: sumRc(refunds.map(r => r.amount), d), refundCount: refunds.length,
      outMoney, outRc: sumRc(outMoney, d), overdue: out.filter(o => o.status === 'overdue'),
      actual, fc, actualRc: sumRc(actual, d), fcRc: sumRc(fc, d),
    }
  }, [f.key])

  // revenue over time, stacked by division (reporting currency)
  const from = f.periodKey === 'all' ? addDays(today(), -364) : f.period.from
  const to = f.periodKey === 'all' ? today() : f.period.to
  const span = diffDays(to, from) + 1
  const bucket: 'day' | 'week' | 'month' = span <= 31 ? 'day' : span <= 140 ? 'week' : 'month'
  const series = useDB(d => {
    if (!f.exp && !f.contact) return finance.revenueSeries(from, to, bucket, f.div, d)
    // Same bucketing as finance.revenueSeries, narrowed to the chosen experience or customer.
    const rows = finance.revenueSeries(from, to, bucket, f.div, d).map(r => ({ ...r, soul: 0, strength: 0, strikers: 0, academy: 0 }))
    const keyOf = (day: string) => bucket === 'month' ? day.slice(0, 7) : bucket === 'week' ? addDays(day, -new Date(day + 'T00:00:00Z').getUTCDay()) : day
    for (const p of d.payments) {
      const day = dateInTz(p.at); if (day < from || day > to) continue
      if ((f.div !== 'all' && p.division !== f.div) || (f.exp && p.experienceId !== f.exp) || (f.contact && p.contactId !== f.contact)) continue
      const r = rows.find(x => x.key === keyOf(day)); if (r) r[p.division] += toRc(finance.netPayment(p, d), d).amount
    }
    return rows
  }, [from, to, bucket, f.div, f.exp, f.contact])
  const divisions = useDB(d => d.divisions)
  const shownDivs = divisions.filter(dv => f.div === 'all' || dv.id === f.div)
  const chartSeries = shownDivs.map(dv => ({ key: dv.id, label: dv.name, color: DIV_COLORS[dv.id], values: series.map(r => r[dv.id as DivisionId]) }))
  const axis = (i: number) => { const k = series[i]?.key ?? ''; return bucket === 'month' ? monthLabel(k, true) : fmtDate(k, { year: false }) }

  const byDiv = useDB(d => finance.revenueByDivision(f.period, d).filter(r => f.div === 'all' || r.division === f.div), [f.period.from, f.period.to, f.div])

  // cash flow: last 6 months, payments net vs actual expenses, converted at demo rates
  const months = monthKeys(6)
  const cash = useDB(d => months.map(k => {
    const inM = d.payments.filter(p => dateInTz(p.at).slice(0, 7) === k && (f.div === 'all' || p.division === f.div) && (!f.exp || p.experienceId === f.exp)).map(p => finance.netPayment(p, d))
    const outM = d.expenses.filter(e => e.status === 'actual' && e.date.slice(0, 7) === k && (f.div === 'all' || e.division === f.div) && (!f.exp || e.experienceId === f.exp)).map(e => e.amount)
    return { k, in: sumRc(inM, d).amount, out: sumRc(outM, d).amount }
  }), [f.div, f.exp, months.join()])

  const fc = useDB(d => finance.forecast(90, d))
  const usd = (a: number): Money => ({ amount: a, currency: 'USD' })
  const planned = data.actualRc.amount + data.fcRc.amount
  const variance = planned ? data.actualRc.amount / planned : 0

  return <div className="col gap16">
    <div className="stats">
      <Stat label="Revenue received" value={<Converted m={data.received} from={data.net} />} hint={<>{mixed(data.net) && <><PerCurrency list={data.net} /> · </>}{data.count} payments</>} />
      <Stat label="Outstanding" value={<Converted m={data.outRc} from={data.outMoney} />} hint={<>{mixed(data.outMoney) ? <PerCurrency list={data.outMoney} /> : `${data.outMoney.length} invoices`}{data.overdue.length > 0 && <> · <A to="/finance?tab=outstanding" className="strong" ><span style={{ color: 'var(--bad)' }}>{data.overdue.length} overdue</span></A></>}</>} />
      <Stat label="Deposits received" value={<Converted m={data.depositsRc} from={data.deposits} />} hint={mixed(data.deposits) ? <PerCurrency list={data.deposits} /> : `${data.deposits.length} deposits`} />
      <Stat label="Refunds" value={<Converted m={data.refundsRc} from={data.refunds} />} hint={<>{data.refundCount} simulated{mixed(data.refunds) && <> · <PerCurrency list={data.refunds} /></>}</>} />
      <Stat label="Expenses actual / forecast" value={<span className="tnum">{compactUsd(data.actualRc.amount)} <span className="faint" style={{ fontWeight: 400 }}>/ {compactUsd(data.fcRc.amount)}</span></span>} hint={planned > 0 ? `${fmtPct(variance)} of costs dated in this period incurred · demo rates` : 'No expenses in period'} />
    </div>
    <FxNote prefix={`${f.period.label}${f.periodKey === 'custom' ? ` (${fmtDate(f.period.from, { year: true })} to ${fmtDate(f.period.to, { year: true })})` : ''}. Revenue is net of simulated refunds. USD totals are converted at demo rates.`} />

    <div className="grid g-main-l">
      <Panel title="Revenue over time" sub={`By division, USD at demo rates · ${bucket === 'month' ? 'monthly' : bucket === 'week' ? 'weekly' : 'daily'}${f.periodKey === 'all' ? ' · last 12 months' : ''}`} actions={<Legend series={chartSeries} />}>
        <BarChart labels={series.map(r => r.key)} series={chartSeries} fmt={compactUsd} axisLabels={axis} height={210} />
      </Panel>
      <Panel title="Revenue by division" sub={`${f.period.label} · USD at demo rates`}>
        <HBars rows={byDiv.map(r => ({ label: r.name, value: r.reporting.amount, color: DIV_COLORS[r.division] }))} fmt={n => fmtMoney(usd(n), { noCents: true })} />
        <div className="divide mt12">{byDiv.map(r => <div key={r.division} className="row between small" style={{ padding: '6px 0' }}><span className="muted">{r.name}</span><span className="row gap12"><PerCurrency list={r.byCurrency} className="small" /><span className="faint xs">{r.count} payments</span></span></div>)}</div>
      </Panel>
    </div>

    <div className="grid g2">
      <Panel title="Cash flow" sub="Last 6 months · money in (payments net of refunds) vs money out (actual expenses) · USD at demo rates" actions={<Legend series={[{ label: 'Money in', color: 'var(--olive)' }, { label: 'Money out', color: 'var(--rust)' }]} />}>
        <BarChart labels={cash.map(c => c.k)} stacked={false} series={[{ key: 'in', label: 'Money in', color: 'var(--olive)', values: cash.map(c => c.in) }, { key: 'out', label: 'Money out', color: 'var(--rust)', values: cash.map(c => c.out) }]} fmt={compactUsd} axisLabels={i => monthLabel(cash[i].k)} height={190} />
        <div className="fin-scroll mt8"><table className="fin-tbl"><thead><tr><th>Month</th>{cash.map(c => <th key={c.k} className="num">{monthLabel(c.k)}</th>)}</tr></thead>
          <tbody><tr><td className="muted">Net</td>{cash.map(c => <td key={c.k} className="num" style={{ color: c.in - c.out < 0 ? 'var(--bad)' : undefined }}>{compactUsd(c.in - c.out)}</td>)}</tr></tbody></table></div>
      </Panel>
      <Panel title="Forecast, next 90 days" sub="All divisions · USD at demo rates · not a promise">
        <div className="fin-kpi">
          <div><div className="k">Scheduled instalments</div><div className="v">{fmtMoney(fc.scheduledRc, { noCents: true })}</div></div>
          <div><div className="k">Recurring, per month</div><div className="v">{fmtMoney(fc.recurringMonthly, { noCents: true })}</div></div>
          <div><div className="k">Projected inflow</div><div className="v">{fmtMoney(fc.total, { noCents: true })}</div></div>
          <div><div className="k">Received, last 90 days</div><div className="v">{fmtMoney(fc.last90, { noCents: true })}</div></div>
        </div>
        <div className="eyebrow mt16 mb8">Assumptions</div>
        <ol className="fin-assume">{fc.assumptions.map(a => <li key={a}>{a}</li>)}</ol>
      </Panel>
    </div>
  </div>
}
