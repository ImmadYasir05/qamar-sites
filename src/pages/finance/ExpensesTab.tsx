import { useEffect, useState } from 'react'
import type { Currency, DivisionId, Expense, ExpenseCategory } from '@/data/types'
import { useDB } from '@/data/db'
import { fmtMoney, fmtDate, toMinor, major, today } from '@/lib/format'
import { finance } from '@/services'
import { Btn, DataTable, DivTag, Modal, Field, Status, MoreMenu, confirm, attempt, toast, Callout, type Column } from '@/ui/kit'
import { type Filters, filterExpenses, PerCurrency, Converted, FxNote, exportCsv, plain, sumRc, toRc, CURRENCIES, EXP_CATS } from './shared'

type Row = Expense & { usd: number; expTitle?: string }

export function ExpensesTab({ f }: { f: Filters }) {
  const rows = useDB(d => filterExpenses(d, f).map(e => ({ ...e, usd: toRc(e.amount, d).amount, expTitle: d.experiences.find(x => x.id === e.experienceId)?.title })), [f.key])
  const totals = useDB(d => { const l = filterExpenses(d, f); return { actual: l.filter(e => e.status === 'actual').map(e => e.amount), forecast: l.filter(e => e.status === 'forecast').map(e => e.amount), actualRc: sumRc(l.filter(e => e.status === 'actual').map(e => e.amount), d), forecastRc: sumRc(l.filter(e => e.status === 'forecast').map(e => e.amount), d) } }, [f.key])
  const [edit, setEdit] = useState<Partial<Expense> | null>(null)
  const remove = async (e: Row) => {
    const ok = await confirm({ title: 'Delete this expense?', body: `${e.description} (${fmtMoney(e.amount)}) will be removed from the demo records.`, confirmLabel: 'Delete', danger: true })
    if (!ok) return
    if (attempt(() => { finance.deleteExpense(e.id); return true })) toast('Expense deleted', { action: { label: 'Undo', onClick: () => { const { id: _id, usd: _u, expTitle: _t, ...rest } = e; attempt(() => finance.saveExpense(rest), 'Expense restored') } } })
  }
  const cols: Column<Row>[] = [
    { key: 'date', header: 'Date', render: e => <span className="tnum">{fmtDate(e.date)}</span>, sort: e => e.date, width: 96 },
    { key: 'desc', header: 'Description', render: e => <span className="strong">{e.description}</span>, sort: e => e.description },
    { key: 'v', header: 'Vendor', render: e => <span className="small muted">{e.vendor}</span>, sort: e => e.vendor },
    { key: 'cat', header: 'Category', render: e => finance.CATEGORY_LABEL[e.category], sort: e => e.category },
    { key: 'div', header: 'Division', render: e => <DivTag id={e.division} short />, sort: e => e.division },
    { key: 'exp', header: 'Experience', render: e => e.expTitle ? <span className="small ellipsis" style={{ display: 'block', maxWidth: 170 }} title={e.expTitle}>{e.expTitle}</span> : <span className="faint">—</span>, sort: e => e.expTitle ?? '' },
    { key: 'amt', header: 'Amount', num: true, render: e => <span className="strong">{fmtMoney(e.amount)}</span>, sort: e => e.amount.currency + String(e.amount.amount).padStart(14, '0') },
    { key: 'usd', header: 'USD (demo rate)', num: true, render: e => <span className="muted">{e.amount.currency === 'USD' ? '—' : fmtMoney({ amount: e.usd, currency: 'USD' })}</span>, sort: e => e.usd },
    { key: 's', header: 'Type', render: e => <Status value={e.status === 'actual' ? 'completed' : 'scheduled'} label={e.status === 'actual' ? 'Actual' : 'Forecast'} />, sort: e => e.status },
    { key: 'x', header: '', width: 40, render: e => <span onClick={ev => ev.stopPropagation()}><MoreMenu items={[{ label: 'Edit', icon: 'edit', perm: 'finance.write', onClick: () => setEdit(e) }, { label: 'Duplicate', icon: 'copy', perm: 'finance.write', onClick: () => { const { id: _id, usd: _u, expTitle: _t, ...rest } = e; setEdit({ ...rest, description: `${e.description} (copy)` }) } }, { sep: true }, { label: 'Delete', icon: 'trash', danger: true, perm: 'finance.write', onClick: () => remove(e) }]} /></span> },
  ]
  const exportIt = () => exportCsv('sahra-expenses', [['Date', 'Description', 'Vendor', 'Category', 'Division', 'Experience', 'Currency', 'Amount', 'USD at demo rate', 'Type'], ...rows.map(e => [e.date, e.description, e.vendor, finance.CATEGORY_LABEL[e.category], e.division, e.expTitle ?? '', e.amount.currency, plain(e.amount), plain({ amount: e.usd, currency: 'USD' }), e.status])])
  return <div className="col gap12">
    <div className="fin-kpi">
      <div><div className="k">Actual</div><div className="v"><Converted m={totals.actualRc} from={totals.actual} /></div><div className="fin-sub"><PerCurrency list={totals.actual} /></div></div>
      <div><div className="k">Forecast</div><div className="v"><Converted m={totals.forecastRc} from={totals.forecast} /></div><div className="fin-sub"><PerCurrency list={totals.forecast} /></div></div>
      <div><div className="k">Planned total</div><div className="v"><Converted m={{ amount: totals.actualRc.amount + totals.forecastRc.amount, currency: 'USD' }} from={[...totals.actual, ...totals.forecast]} /></div><div className="fin-sub">{rows.length} expense lines</div></div>
    </div>
    <DataTable rows={rows} columns={cols} rowKey={e => e.id} onRowClick={e => setEdit(e)} initialSort={{ key: 'date', dir: -1 }} dense
      toolbar={<div className="row wrap" style={{ padding: '8px 12px', borderBottom: '1px solid var(--line)' }}><span className="small muted">Original currency first; USD shown at demo rates</span><span className="end row gap4"><Btn size="sm" icon="download" perm="finance.export" onClick={exportIt}>Export CSV</Btn><Btn size="sm" variant="primary" icon="plus" perm="finance.write" onClick={() => setEdit({ date: today(), status: 'actual', category: 'other', division: f.div === 'all' ? 'soul' : f.div, experienceId: f.exp, amount: { amount: 0, currency: 'USD' } })}>Add expense</Btn></span></div>}
      footerNote={<FxNote prefix="USD column is converted at demo rates." />}
      mobileCard={e => <><div className="row between"><span className="strong ellipsis">{e.description}</span><span className="tnum strong">{fmtMoney(e.amount)}</span></div><div className="kv"><span>{fmtDate(e.date)}</span><span>{finance.CATEGORY_LABEL[e.category]}</span><span>{e.status === 'actual' ? 'Actual' : 'Forecast'}</span>{e.amount.currency !== 'USD' && <span className="tnum">{fmtMoney({ amount: e.usd, currency: 'USD' })} at demo rate</span>}</div></>} />
    <ExpenseModal value={edit} onClose={() => setEdit(null)} />
  </div>
}

function ExpenseModal({ value, onClose }: { value: Partial<Expense> | null; onClose: () => void }) {
  const exps = useDB(d => d.experiences.slice().sort((a, b) => b.startDate.localeCompare(a.startDate)))
  const divisions = useDB(d => d.divisions)
  const [v, setV] = useState({ description: '', vendor: '', category: 'other' as ExpenseCategory, division: 'soul' as DivisionId, experienceId: '', currency: 'USD' as Currency, amount: '', date: today(), status: 'actual' as Expense['status'] })
  const [err, setErr] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!value) return
    setV({ description: value.description ?? '', vendor: value.vendor ?? '', category: value.category ?? 'other', division: value.division ?? 'soul', experienceId: value.experienceId ?? '', currency: value.amount?.currency ?? 'USD', amount: value.amount?.amount ? major(value.amount).toFixed(2) : '', date: value.date ?? today(), status: value.status ?? 'actual' })
    setErr({})
  }, [value])
  const set = <K extends keyof typeof v>(k: K, x: (typeof v)[K]) => setV(s => ({ ...s, [k]: x }))
  const save = () => {
    const e: Record<string, string> = {}, n = Number(v.amount)
    if (!v.description.trim()) e.description = 'Describe the expense.'
    if (!v.amount.trim() || !Number.isFinite(n) || n <= 0) e.amount = 'Enter an amount greater than zero.'
    if (!v.date) e.date = 'Pick a date.'
    setErr(e); if (Object.keys(e).length) return
    const ok = attempt(() => { finance.saveExpense({ id: value?.id, description: v.description.trim(), vendor: v.vendor.trim() || '—', category: v.category, division: v.division, experienceId: v.experienceId || undefined, amount: { amount: toMinor(n, v.currency), currency: v.currency }, date: v.date, status: v.status }); return true }, value?.id ? 'Expense updated' : 'Expense added')
    if (ok) onClose()
  }
  const linked = exps.find(x => x.id === v.experienceId)
  return <Modal open={!!value} onClose={onClose} title={value?.id ? 'Edit expense' : 'Add expense'} size="wide"
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="finance.write" onClick={save}>{value?.id ? 'Save changes' : 'Add expense'}</Btn></>}>
    <div className="form-grid">
      <Field label="Description" error={err.description} className="full"><input className="input" value={v.description} onChange={e => set('description', e.target.value)} placeholder="For example: Madinah hotel, 5 nights" /></Field>
      <Field label="Vendor"><input className="input" value={v.vendor} onChange={e => set('vendor', e.target.value)} /></Field>
      <Field label="Category"><select className="select" value={v.category} onChange={e => set('category', e.target.value as ExpenseCategory)}>{EXP_CATS.map(c => <option key={c} value={c}>{finance.CATEGORY_LABEL[c]}</option>)}</select></Field>
      <Field label="Division"><select className="select" value={v.division} onChange={e => set('division', e.target.value as DivisionId)}>{divisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
      <Field label="Retreat or event" hint="Optional. Links the cost to profitability reports."><select className="select" value={v.experienceId} onChange={e => { const x = exps.find(y => y.id === e.target.value); setV(s => ({ ...s, experienceId: e.target.value, division: x?.division ?? s.division })) }}><option value="">Not linked</option>{exps.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>
      <Field label="Amount" error={err.amount} hint="Enter it in the currency it was paid in."><div className="row gap4"><select className="select" style={{ width: 90 }} value={v.currency} onChange={e => set('currency', e.target.value as Currency)} aria-label="Currency">{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select><input className="input tnum" inputMode="decimal" style={{ textAlign: 'right' }} value={v.amount} onChange={e => set('amount', e.target.value)} /></div></Field>
      <Field label="Date" error={err.date}><input type="date" className="input" value={v.date} onChange={e => set('date', e.target.value)} /></Field>
      <Field label="Type"><select className="select" value={v.status} onChange={e => set('status', e.target.value as Expense['status'])}><option value="actual">Actual (incurred)</option><option value="forecast">Forecast (planned)</option></select></Field>
      {linked && linked.timezone !== 'America/New_York' && <div className="full"><Callout>Linked to {linked.title}. Local currency costs stay in their original currency and are converted at demo rates only for reports.</Callout></div>}
    </div>
  </Modal>
}
