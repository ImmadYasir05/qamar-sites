import { useState } from 'react'
import type { Currency, Expense, ExpenseCategory, Experience, Money } from '@/data/types'
import { useDB } from '@/data/db'
import { finance, core } from '@/services'
import { Btn, Badge, Modal, Field, Panel, Empty, Callout, Seg, attempt, confirm, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { fmtMoney, fmtMoneyList, convert, fmtDate, today, major, cx } from '@/lib/format'
import { NoAccess, MoneyInput, parseMoney, CURRENCIES } from '../shared'

const cats = Object.keys(finance.CATEGORY_LABEL) as ExpenseCategory[]

export function BudgetTab({ e }: { e: Experience }) {
  const [editing, setEditing] = useState<Partial<Expense> | null>(null)
  const data = useDB(d => ({
    fin: finance.experienceFinance(e.id, d),
    expenses: d.expenses.filter(x => x.experienceId === e.id).sort((a, b) => a.date.localeCompare(b.date)),
    fx: d.settings.fxToUSD, fxNote: d.settings.fxNote, rc: d.settings.reportingCurrency,
    canRead: core.can('finance.read', d),
  }), [e.id])
  if (!data.canRead) return <NoAccess perm="finance.read" what="The retreat budget" />
  const { fin, fx, rc } = data
  const usd = (m: Money) => convert(m, rc, fx)
  const usedCurrencies = [...new Set(data.expenses.map(x => x.amount.currency).concat(fin.billed.map(b => b.currency)))].filter(c => c !== rc)
  const remove = async (x: Expense) => {
    if (!await confirm({ title: `Delete "${x.description}"?`, danger: true, confirmLabel: 'Delete expense', body: `${fmtMoney(x.amount)} · ${finance.CATEGORY_LABEL[x.category]} · ${x.status}` })) return
    const { id: _id, ...rest } = x
    if (attempt(() => { finance.deleteExpense(x.id); return true })) toast('Expense deleted', { action: { label: 'Undo', onClick: () => attempt(() => finance.saveExpense(rest)) } })
  }

  if (!fin.hasData && !data.expenses.length && !fin.billed.length) return <div className="panel"><Empty icon="coins" title="No budget yet" body="Add forecast costs for accommodation, transport, activities and facilitators. Revenue appears as participants are invoiced." action={<Btn variant="primary" icon="plus" perm="finance.write" onClick={() => setEditing({ status: 'forecast', category: 'accommodation' })}>Add expense</Btn>} />
    {editing && <ExpenseModal e={e} x={editing} onClose={() => setEditing(null)} />}</div>

  const marginPct = fin.billedRc.amount ? fin.projectedMargin.amount / fin.billedRc.amount : 0
  return <div className="col gap16">
    <div className="stats">
      <div className="stat"><div className="k">Billed</div><div className="v" style={{ fontSize: 18 }}>{fmtMoney(fin.billedRc)}</div><div className="d">{fmtMoneyList(fin.billed)}</div></div>
      <div className="stat"><div className="k">Received <Badge tone="gold" plain>Simulated</Badge></div><div className="v" style={{ fontSize: 18, color: 'var(--ok)' }}>{fmtMoney(fin.received)}</div><div className="d">{fmtMoneyList(fin.receivedByCurrency)}</div></div>
      <div className="stat"><div className="k">Outstanding</div><div className="v" style={{ fontSize: 18 }}>{fmtMoneyList(fin.outstanding.filter(o => o.amount > 0))}</div><div className="d">On open invoices</div></div>
      <div className="stat"><div className="k">Projected costs</div><div className="v" style={{ fontSize: 18 }}>{fmtMoney(fin.costForecast)}</div><div className="d">{fmtMoney(fin.costActual)} actual so far</div></div>
      <div className="stat"><div className="k">Projected margin</div><div className="v" style={{ fontSize: 18, color: fin.projectedMargin.amount < 0 ? 'var(--bad)' : undefined }}>{fmtMoney(fin.projectedMargin)}</div><div className="d">{fin.billedRc.amount ? `${Math.round(marginPct * 100)}% of billed` : 'Nothing billed yet'}</div></div>
    </div>
    <Callout tone="info">Amounts are kept in their original currency{usedCurrencies.length ? ` (${usedCurrencies.join(', ')})` : ''} and converted to {rc} at demo rates for totals{usedCurrencies.length ? `: ${usedCurrencies.map(c => `1 ${c} = $${fx[c as Currency]}`).join(' · ')}` : ''}. {data.fxNote}</Callout>

    <Panel title="By category" sub={`Forecast and actual, original currency with ${rc} converted at demo rates`} tight actions={<Btn size="sm" icon="plus" perm="finance.write" onClick={() => setEditing({ status: 'forecast', category: 'other' })}>Add expense</Btn>}>
      <div className="tbl-scroll"><table className="tbl">
        <thead><tr><th>Category</th><th className="num">Forecast</th><th className="num">Actual</th><th className="num">Forecast ({rc})</th><th className="num">Actual ({rc})</th><th style={{ width: 160 }}>Spent of forecast</th></tr></thead>
        <tbody>{fin.cats.map(c => { const tot = c.reportingForecast.amount + c.reportingActual.amount; return <tr key={c.category}>
          <td className="strong">{finance.CATEGORY_LABEL[c.category]}</td>
          <td className="num tnum">{c.forecast.length ? fmtMoneyList(c.forecast) : <span className="faint">—</span>}</td>
          <td className="num tnum">{c.actual.length ? fmtMoneyList(c.actual) : <span className="faint">—</span>}</td>
          <td className="num tnum muted">{fmtMoney(c.reportingForecast, { noCents: true })}</td>
          <td className="num tnum muted">{fmtMoney(c.reportingActual, { noCents: true })}</td>
          <td><div className="bar"><i style={{ width: `${tot ? c.reportingActual.amount / tot * 100 : 0}%` }} /></div></td>
        </tr> })}</tbody>
        <tfoot><tr><td className="strong" style={{ padding: '0 12px', height: 40 }}>Total ({rc}, converted)</td><td /><td /><td className="num tnum strong" style={{ padding: '0 12px' }}>{fmtMoney({ amount: fin.costForecast.amount - fin.costActual.amount, currency: rc }, { noCents: true })}</td><td className="num tnum strong" style={{ padding: '0 12px' }}>{fmtMoney(fin.costActual, { noCents: true })}</td><td /></tr></tfoot>
      </table></div>
    </Panel>

    <Panel title="Expenses" sub={`${data.expenses.length} line${data.expenses.length === 1 ? '' : 's'} · click to edit`} tight>
      {data.expenses.length ? <div className="divide">{data.expenses.map(x => <div key={x.id} className="list-row click" role="button" tabIndex={0} onClick={() => setEditing(x)} onKeyDown={ev => { if (ev.key === 'Enter') setEditing(x) }}>
        <span className="tnum xs faint" style={{ width: 50, flex: 'none' }}>{fmtDate(x.date)}</span>
        <div className="grow" style={{ minWidth: 0 }}><div className="small strong ellipsis">{x.description}</div><div className="xs faint">{finance.CATEGORY_LABEL[x.category]} · {x.vendor}</div></div>
        <Badge tone={x.status === 'actual' ? 'olive' : 'neutral'}>{x.status === 'actual' ? 'Actual' : 'Forecast'}</Badge>
        <div style={{ textAlign: 'right', width: 120, flex: 'none' }}><div className="tnum small strong">{fmtMoney(x.amount)}</div>{x.amount.currency !== rc && <div className="tnum xs faint">≈ {fmtMoney(usd(x.amount), { noCents: true })}</div>}</div>
        <span onClick={ev => ev.stopPropagation()}><Btn size="xs" variant="ghost" icon="trash" title="Delete expense" perm="finance.write" onClick={() => remove(x)} /></span>
      </div>)}</div> : <div className="panel-b small faint">No expenses recorded yet.</div>}
    </Panel>
    {editing && <ExpenseModal e={e} x={editing} onClose={() => setEditing(null)} />}
  </div>
}

function ExpenseModal({ e, x, onClose }: { e: Experience; x: Partial<Expense>; onClose: () => void }) {
  const local: Currency = e.timezone === 'Asia/Dhaka' ? 'BDT' : e.timezone === 'Asia/Riyadh' ? 'SAR' : 'USD'
  const [f, setF] = useState({ category: x.category ?? 'other' as ExpenseCategory, description: x.description ?? '', vendor: x.vendor ?? '', currency: x.amount?.currency ?? local, amount: x.amount ? String(major(x.amount)) : '', date: x.date ?? today(), status: x.status ?? 'forecast' as Expense['status'] })
  const set = (p: Partial<typeof f>) => setF(v => ({ ...v, ...p }))
  const money = parseMoney(f.amount, f.currency)
  const fx = useDB(d => d.settings.fxToUSD)
  const err = !f.description.trim() ? 'Add a description' : !money || money.amount <= 0 ? 'Enter an amount' : ''
  const save = () => {
    if (err || !money) return
    if (attempt(() => { finance.saveExpense({ ...(x.id ? { id: x.id } : {}), division: e.division, experienceId: e.id, category: f.category, description: f.description.trim(), vendor: f.vendor.trim() || '—', amount: money, date: f.date, status: f.status }); return true }, x.id ? 'Expense updated' : 'Expense added')) onClose()
  }
  return <Modal open onClose={onClose} title={x.id ? 'Edit expense' : 'Add expense'} sub="Demonstration figures. No bookkeeping system is updated."
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="finance.write" disabled={!!err} onClick={save}>{x.id ? 'Save' : 'Add expense'}</Btn></>}>
    <div className="form-grid">
      <Field label="Description" className="full"><input className="input" data-autofocus value={f.description} onChange={ev => set({ description: ev.target.value })} placeholder="e.g. Guesthouse, 13 nights (demo)" /></Field>
      <Field label="Category"><select className="select" value={f.category} onChange={ev => set({ category: ev.target.value as ExpenseCategory })}>{cats.map(c => <option key={c} value={c}>{finance.CATEGORY_LABEL[c]}</option>)}</select></Field>
      <Field label="Vendor"><input className="input" value={f.vendor} onChange={ev => set({ vendor: ev.target.value })} /></Field>
      <Field label="Currency" hint="Record it in the currency it is paid in."><select className="select" value={f.currency} onChange={ev => set({ currency: ev.target.value as Currency })}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Amount" hint={money && f.currency !== 'USD' ? `≈ ${fmtMoney(convert(money, 'USD', fx), { noCents: true })} at demo rates` : undefined}><MoneyInput currency={f.currency} value={f.amount} onChange={v => set({ amount: v })} /></Field>
      <Field label="Date"><input type="date" className="input" value={f.date} onChange={ev => set({ date: ev.target.value })} /></Field>
      <Field label="Status"><Seg value={f.status} onChange={v => set({ status: v })} options={[{ id: 'forecast', label: 'Forecast' }, { id: 'actual', label: 'Actual' }]} /></Field>
    </div>
    <div className={cx('xs faint mt12')}><Icon name="info" size={12} style={{ verticalAlign: -2 }} /> Totals never add currencies together directly; they convert to USD at the demo rates in Settings.</div>
  </Modal>
}
