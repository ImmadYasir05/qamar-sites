// Shared helpers for the Finance module. Everything here is reporting for a demonstration:
// every payment and refund is simulated, and currencies are never added together as equivalents.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Currency, DB, DivisionId, Expense, ExpenseCategory, Money, Payment, PaymentMethod } from '@/data/types'
import { useDB } from '@/data/db'
import { setQuery } from '@/lib/router'
import { fmtMoney, byCurrency, convert, sumConverted, fullName, csv, download, dateInTz, addDays, today, cx } from '@/lib/format'
import { analytics, finance } from '@/services'
import { useScope } from '@/shell/division'
import { Avatar, DateRange, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import type { Period } from '@/services/finance'

export const CURRENCIES: Currency[] = ['USD', 'CAD', 'GBP', 'SAR', 'BDT']
export const METHOD_LABEL: Record<PaymentMethod, string> = { 'stripe-link': 'Stripe link (demo)', card: 'Card (demo)', 'bank-transfer': 'Bank transfer', cash: 'Cash', zelle: 'Zelle' }
export const KIND_LABEL: Record<Payment['kind'], string> = { deposit: 'Deposit', instalment: 'Instalment', full: 'Full / balance', pass: 'Class pass', order: 'Academy order', membership: 'Membership', coaching: 'Coaching' }
export const PAY_STATUSES: Payment['status'][] = ['succeeded', 'pending', 'partially-refunded', 'refunded', 'failed']
export const INV_STATUSES = ['draft', 'open', 'partially-paid', 'overdue', 'paid', 'void'] as const
export const EXP_CATS = Object.keys(finance.CATEGORY_LABEL) as ExpenseCategory[]

// ------------------------------------------------------------ periods
export type PeriodChoice = analytics.PeriodKey | 'last90' | 'last12' | 'all'
export const PERIOD_OPTIONS: { id: PeriodChoice; label: string }[] = [
  { id: 'all', label: 'All dates' }, { id: 'today', label: 'Today' }, { id: 'week', label: 'This week' }, { id: 'month', label: 'This month' },
  { id: 'quarter', label: 'This quarter' }, { id: 'year', label: 'This year' }, { id: 'last90', label: 'Last 90 days' }, { id: 'last12', label: 'Last 12 months' }, { id: 'custom', label: 'Custom range' },
]
export function periodOf(key: PeriodChoice, custom?: { from: string; to: string }): Period {
  const t = today()
  if (key === 'all') return { from: '2000-01-01', to: '2099-12-31', label: 'All dates' }
  if (key === 'last90') return { from: addDays(t, -89), to: t, label: 'Last 90 days' }
  if (key === 'last12') return { from: addDays(t, -364), to: t, label: 'Last 12 months' }
  return analytics.periodFor(key, custom)
}

// ------------------------------------------------------------ URL filters
export interface Filters {
  periodKey: PeriodChoice; period: Period; custom: { from: string; to: string }
  div: DivisionId | 'all'; exp?: string; contact?: string; status?: string; kind?: string; method?: string; cat?: string; est?: string
  key: string
}
/** Reads the shared finance filters from the URL. Division defaults to the sidebar scope. */
export function useFilters(query: URLSearchParams, defaultPeriod: PeriodChoice): Filters {
  const { scope } = useScope()
  const periodKey = (query.get('period') as PeriodChoice | null) ?? defaultPeriod
  const custom = { from: query.get('from') ?? addDays(today(), -30), to: query.get('to') ?? today() }
  const period = periodOf(PERIOD_OPTIONS.some(o => o.id === periodKey) ? periodKey : defaultPeriod, custom)
  const div = (query.get('div') as DivisionId | 'all' | null) ?? scope
  const g = (k: string) => query.get(k) || undefined
  const f = { periodKey, period, custom, div, exp: g('exp'), contact: g('contact'), status: g('status'), kind: g('kind'), method: g('method'), cat: g('cat'), est: g('est') }
  return { ...f, key: JSON.stringify({ ...f, period: [period.from, period.to] }) }
}
export const inPeriod = (day: string, p: Period) => day >= p.from && day <= p.to
export function filterPayments(d: DB, f: Filters, opts: { ignoreStatus?: boolean } = {}) {
  return d.payments.filter(p => {
    if (!inPeriod(dateInTz(p.at), f.period)) return false
    if (f.div !== 'all' && p.division !== f.div) return false
    if (f.exp && p.experienceId !== f.exp) return false
    if (f.contact && p.contactId !== f.contact) return false
    if (!opts.ignoreStatus && f.status && p.status !== f.status) return false
    if (f.kind && p.kind !== f.kind) return false
    if (f.method && p.method !== f.method) return false
    return true
  })
}
export function filterExpenses(d: DB, f: Filters) {
  return d.expenses.filter(e => inPeriod(e.date, f.period) && (f.div === 'all' || e.division === f.div) && (!f.exp || e.experienceId === f.exp) && (!f.cat || e.category === f.cat) && (!f.est || e.status === f.est))
}

// ------------------------------------------------------------ money display
export function useFx() { return useDB(d => ({ fx: d.settings.fxToUSD, rc: d.settings.reportingCurrency, note: d.settings.fxNote })) }
export const toRc = (m: Money, d: DB) => convert(m, d.settings.reportingCurrency, d.settings.fxToUSD)
export const sumRc = (list: Money[], d: DB) => sumConverted(list, d.settings.reportingCurrency, d.settings.fxToUSD)
export const mixed = (list: Money[]) => new Set(list.map(m => m.currency)).size > 1 || list.some(m => m.currency !== 'USD')

/** Amounts in their original currencies, side by side. Never summed across currencies. */
export function PerCurrency({ list, empty = '—', className }: { list: Money[]; empty?: string; className?: string }) {
  const g = byCurrency(list).filter(m => m.amount !== 0)
  if (!g.length) return <span className={cx('tnum faint', className)}>{empty}</span>
  return <span className={cx('tnum', className)}>{g.map((m, i) => <span key={m.currency} style={{ whiteSpace: 'nowrap' }}>{i > 0 && <span className="faint"> · </span>}{fmtMoney(m)}</span>)}</span>
}
/** A reporting-currency figure that was converted from other currencies. */
export function Converted({ m, from }: { m: Money; from?: Money[] }) {
  const { note } = useFx()
  const show = !from || mixed(from)
  return <span className="tnum" title={show ? `Converted at demo rates. ${note}` : undefined}>{fmtMoney(m)}{show && <sup className="faint" style={{ fontSize: 9, marginLeft: 2 }}>fx</sup>}</span>
}
export function FxNote({ prefix = 'Totals in USD are converted at demo rates.' }: { prefix?: string }) {
  const { note, fx } = useFx()
  return <div className="xs faint">{prefix} {note} Rates: {(Object.keys(fx) as Currency[]).filter(c => c !== 'USD').map(c => `1 ${c} = $${fx[c]}`).join(', ')}.</div>
}

// ------------------------------------------------------------ CSV
export function exportCsv(name: string, rows: (string | number)[][]) {
  download(`${name}-${today()}.csv`, csv(rows))
  toast(`Exported ${rows.length - 1} rows (demo data)`)
}
export const plain = (m?: Money) => m ? (m.amount / 100).toFixed(2) : ''

// ------------------------------------------------------------ contact picker
export function ContactPicker({ value, onChange, placeholder = 'Search customers', size = 'sm', invalid }: { value?: string; onChange: (id: string | undefined) => void; placeholder?: string; size?: 'sm' | 'md'; invalid?: boolean }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [act, setAct] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const selected = useDB(d => d.contacts.find(c => c.id === value), [value])
  const results = useDB(d => {
    const s = q.trim().toLowerCase()
    return d.contacts.filter(c => c.status === 'active' && (!s || `${c.firstName} ${c.lastName} ${c.email}`.toLowerCase().includes(s))).slice(0, 8)
  }, [q])
  useEffect(() => { if (!open) return; const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }; window.addEventListener('mousedown', h); return () => window.removeEventListener('mousedown', h) }, [open])
  if (selected) return <div className={cx('row', 'fin-picked', size === 'md' && 'md')}><Avatar name={fullName(selected)} /><span className="grow ellipsis"><span className="strong">{fullName(selected)}</span> <span className="faint xs">{selected.email}</span></span><button type="button" className="btn ghost xs icon" title="Clear customer" onClick={() => onChange(undefined)}><Icon name="x" /></button></div>
  const pick = (id: string) => { onChange(id); setQ(''); setOpen(false) }
  return <div ref={ref} style={{ position: 'relative', minWidth: 200 }} className={cx('input-wrap', invalid && 'fin-invalid')}>
    <Icon name="search" />
    <input className={cx('input', size === 'sm' && 'sm')} value={q} placeholder={placeholder} aria-label={placeholder} role="combobox" aria-expanded={open}
      onFocus={() => setOpen(true)} onChange={e => { setQ(e.target.value); setOpen(true); setAct(0) }}
      onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setAct(a => Math.min(results.length - 1, a + 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setAct(a => Math.max(0, a - 1)) } if (e.key === 'Enter' && results[act]) { e.preventDefault(); pick(results[act].id) } if (e.key === 'Escape') setOpen(false) }} />
    {open && <div className="menu" role="listbox" style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4, maxWidth: 'none' }}>
      {results.map((c, i) => <button key={c.id} type="button" role="option" aria-selected={i === act} className={cx(i === act && 'act')} onMouseEnter={() => setAct(i)} onClick={() => pick(c.id)}><Avatar name={fullName(c)} /><span className="grow ellipsis">{fullName(c)} <span className="faint xs">{c.email}</span></span></button>)}
      {!results.length && <div className="faint small" style={{ padding: '6px 9px' }}>No matching contacts</div>}
    </div>}
  </div>
}

// ------------------------------------------------------------ filter bar
export type FilterKey = 'period' | 'division' | 'experience' | 'customer' | 'payStatus' | 'invStatus' | 'kind' | 'method' | 'category' | 'expStatus'
export function FilterBar({ f, show, extra, query }: { f: Filters; show: FilterKey[]; extra?: ReactNode; query: URLSearchParams }) {
  const { scope } = useScope()
  const divisions = useDB(d => d.divisions)
  const exps = useDB(d => d.experiences.filter(e => f.div === 'all' || e.division === f.div || e.id === f.exp).sort((a, b) => b.startDate.localeCompare(a.startDate)), [f.div, f.exp])
  const has = (k: FilterKey) => show.includes(k)
  const set = (patch: Record<string, string | undefined>) => setQuery(patch)
  const dirty = ['period', 'from', 'to', 'exp', 'contact', 'status', 'kind', 'method', 'cat', 'est'].some(k => query.has(k)) || f.div !== scope
  return <div className="filters fin-filters">
    {has('period') && <select className="select sm" style={{ width: 'auto' }} aria-label="Date range" value={f.periodKey} onChange={e => set({ period: e.target.value, from: undefined, to: undefined })}>{PERIOD_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select>}
    {has('period') && f.periodKey === 'custom' && <DateRange value={f.custom} onChange={v => set({ from: v.from, to: v.to })} />}
    {has('division') && <select className="select sm" style={{ width: 'auto' }} aria-label="Division" value={f.div} onChange={e => set({ div: e.target.value === scope ? undefined : e.target.value, exp: undefined })}><option value="all">All divisions</option>{divisions.map(d => <option key={d.id} value={d.id}>{d.name}{d.confirmed ? '' : ' (unconfirmed)'}</option>)}</select>}
    {has('experience') && <select className="select sm" style={{ width: 'auto', maxWidth: 230 }} aria-label="Retreat or event" value={f.exp ?? ''} onChange={e => set({ exp: e.target.value })}><option value="">All retreats and events</option>{exps.map(e => <option key={e.id} value={e.id}>{e.title}{e.type === 'event' ? ' (event)' : ''}</option>)}</select>}
    {has('customer') && <div style={{ width: 220 }}><ContactPicker value={f.contact} onChange={id => set({ contact: id })} placeholder="Customer" /></div>}
    {has('payStatus') && <select className="select sm" style={{ width: 'auto' }} aria-label="Payment status" value={f.status ?? ''} onChange={e => set({ status: e.target.value })}><option value="">Any status</option>{PAY_STATUSES.map(s => <option key={s} value={s}>{s === 'succeeded' ? 'Succeeded' : s === 'partially-refunded' ? 'Part refunded' : s[0].toUpperCase() + s.slice(1)}</option>)}</select>}
    {has('invStatus') && <select className="select sm" style={{ width: 'auto' }} aria-label="Invoice status" value={f.status ?? ''} onChange={e => set({ status: e.target.value })}><option value="">Any status</option>{INV_STATUSES.map(s => <option key={s} value={s}>{s === 'partially-paid' ? 'Part paid' : s[0].toUpperCase() + s.slice(1)}</option>)}</select>}
    {has('kind') && <select className="select sm" style={{ width: 'auto' }} aria-label="Product" value={f.kind ?? ''} onChange={e => set({ kind: e.target.value })}><option value="">All products</option>{(Object.keys(KIND_LABEL) as Payment['kind'][]).map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select>}
    {has('method') && <select className="select sm" style={{ width: 'auto' }} aria-label="Payment method" value={f.method ?? ''} onChange={e => set({ method: e.target.value })}><option value="">All methods</option>{(Object.keys(METHOD_LABEL) as PaymentMethod[]).map(k => <option key={k} value={k}>{METHOD_LABEL[k]}</option>)}</select>}
    {has('category') && <select className="select sm" style={{ width: 'auto' }} aria-label="Category" value={f.cat ?? ''} onChange={e => set({ cat: e.target.value })}><option value="">All categories</option>{EXP_CATS.map(k => <option key={k} value={k}>{finance.CATEGORY_LABEL[k]}</option>)}</select>}
    {has('expStatus') && <select className="select sm" style={{ width: 'auto' }} aria-label="Actual or forecast" value={f.est ?? ''} onChange={e => set({ est: e.target.value })}><option value="">Actual and forecast</option><option value="actual">Actual</option><option value="forecast">Forecast</option></select>}
    {dirty && <button type="button" className="btn ghost sm" onClick={() => set({ period: undefined, from: undefined, to: undefined, div: undefined, exp: undefined, contact: undefined, status: undefined, kind: undefined, method: undefined, cat: undefined, est: undefined })}>Clear filters</button>}
    {extra && <div className="row gap4 end">{extra}</div>}
  </div>
}

// ------------------------------------------------------------ misc
export const expenseRc = (e: Expense, d: DB) => toRc(e.amount, d)
export function monthKeys(n: number, end = today()) { const out: string[] = []; const [y, m] = end.split('-').map(Number); for (let i = n - 1; i >= 0; i--) { const dt = new Date(Date.UTC(y, m - 1 - i, 1)); out.push(dt.toISOString().slice(0, 7)) } return out }
export const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const monthLabel = (k: string, withYear = false) => `${MONTH_SHORT[Number(k.slice(5, 7)) - 1]}${withYear ? ` ${k.slice(2, 4)}` : ''}`
export const compactUsd = (n: number) => fmtMoney({ amount: n, currency: 'USD' }, { compact: true, noCents: true })
export const paymentRemaining = (p: Payment, d: DB) => p.amount.amount - d.refunds.filter(r => r.paymentId === p.id).reduce((a, r) => a + r.amount.amount, 0)

export const FIN_CSS = `
.fin-picked { min-height: 27px; padding: 0 4px 0 6px; border: 1px solid var(--line-2); border-radius: 7px; background: var(--raised); font-size: 12.5px; min-width: 200px }
.fin-picked.md { min-height: 32px }
.fin-invalid .input { border-color: var(--bad) }
.fin-banner { display: flex; gap: 10px; align-items: center; padding: 8px 12px; border: 1px solid color-mix(in srgb, var(--gold) 40%, var(--line)); background: var(--gold-soft); border-radius: var(--r); font-size: 12.5px; color: var(--text-2); margin-bottom: 14px }
.fin-banner svg { width: 15px; height: 15px; flex: none; color: var(--gold) }
.fin-amt { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap }
.fin-sub { font-size: 11.5px; color: var(--text-3); font-variant-numeric: tabular-nums }
.fin-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px }
.fin-tbl th { text-align: left; font-weight: 500; color: var(--text-3); font-size: 11.5px; padding: 6px 8px; border-bottom: 1px solid var(--line); white-space: nowrap }
.fin-tbl td { padding: 7px 8px; border-bottom: 1px solid var(--line); vertical-align: top }
.fin-tbl tr:last-child td { border-bottom: 0 }
.fin-tbl .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap }
.fin-tbl tfoot td { font-weight: 600; border-top: 1px solid var(--line-2) }
.fin-scroll { overflow-x: auto }
.fin-assume { margin: 0; padding-left: 18px; font-size: 12.5px; color: var(--text-2) } .fin-assume li + li { margin-top: 3px }
.fin-kpi { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px }
.fin-kpi > div { padding: 10px 12px; border: 1px solid var(--line); border-radius: var(--r); background: var(--surface-2) }
.fin-kpi .k { font-size: 11.5px; color: var(--text-3) } .fin-kpi .v { font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; margin-top: 2px }
@media (max-width: 720px) { .fin-filters > * { flex: 1 1 140px } .fin-filters .end { margin-left: 0 } }
`
export function FinStyles() { return <style>{FIN_CSS}</style> }
