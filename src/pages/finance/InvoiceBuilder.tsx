import { useMemo, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { Currency, DivisionId, InstalmentPlanItem, InvoiceLine, Invoice } from '@/data/types'
import { useDB } from '@/data/db'
import { navigate } from '@/lib/router'
import { uid } from '@/lib/ids'
import { fmtMoney, fmtDate, fmtRange, toMinor, major, today, addDays, diffDays, cx } from '@/lib/format'
import { finance } from '@/services'
import { useScope } from '@/shell/division'
import { PageHeader, Btn, Panel, Field, Callout, attempt, confirm, Verified } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { InvoiceDocument } from './InvoiceDocument'
import { ContactPicker, CURRENCIES, FinStyles } from './shared'

interface LineForm { id: string; description: string; qty: string; unit: string; discountPct: string; taxRate: string; credit?: string }
interface SchedForm { id: string; label: string; due: string; amount: string }
const blankLine = (): LineForm => ({ id: uid('ln'), description: '', qty: '1', unit: '', discountPct: '0', taxRate: '0' })
const num = (s: string) => { const n = Number(s.replace(/,/g, '')); return s.trim() === '' || !Number.isFinite(n) ? NaN : n }
const fixed2 = (minor: number, c: Currency) => major({ amount: minor, currency: c }).toFixed(2)

export default function InvoiceBuilder({ query }: PageProps) {
  const { scope } = useScope()
  const divisions = useDB(d => d.divisions)
  const experiences = useDB(d => d.experiences.filter(e => e.status !== 'archived' && e.status !== 'cancelled').sort((a, b) => b.startDate.localeCompare(a.startDate)))
  const discounts = useDB(d => d.discounts.filter(x => x.active))
  const initialExp = useDB(d => d.experiences.find(e => e.id === query.get('exp')), [])

  const [contactId, setContactId] = useState<string | undefined>(query.get('contact') ?? undefined)
  const [division, setDivision] = useState<DivisionId>(initialExp?.division ?? (scope === 'all' ? 'soul' : scope))
  const [experienceId, setExperienceId] = useState<string>(initialExp?.id ?? '')
  const [currency, setCurrency] = useState<Currency>(initialExp?.price?.currency ?? 'USD')
  const [lines, setLines] = useState<LineForm[]>(() => initialExp?.price ? [{ ...blankLine(), description: initialExp.title, unit: fixed2(initialExp.price.amount, initialExp.price.currency) }] : [blankLine()])
  const [issueDate, setIssueDate] = useState(today())
  const [dueDate, setDueDate] = useState(addDays(today(), 30))
  const [schedule, setSchedule] = useState<SchedForm[]>([])
  const [notes, setNotes] = useState('')
  const [code, setCode] = useState('')
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)

  const exp = experiences.find(e => e.id === experienceId)
  // ---- derived invoice (exact integer minor units)
  const invLines: InvoiceLine[] = useMemo(() => lines.map(l => ({ id: l.id, description: l.description.trim(), quantity: Number.isFinite(num(l.qty)) ? num(l.qty) : 0, unit: Number.isFinite(num(l.unit)) ? toMinor(num(l.unit), currency) : 0, discountPct: clampPct(num(l.discountPct)), taxRate: clampPct(num(l.taxRate)) })), [lines, currency])
  const invSchedule: InstalmentPlanItem[] = useMemo(() => schedule.map(s => ({ id: s.id, label: s.label.trim(), due: s.due, amount: Number.isFinite(num(s.amount)) ? toMinor(num(s.amount), currency) : 0 })), [schedule, currency])
  const totals = finance.invoiceTotals({ lines: invLines, currency })
  const schedSum = invSchedule.reduce((a, s) => a + s.amount, 0)
  const schedDiff = totals.total - schedSum
  const m = (a: number) => fmtMoney({ amount: a, currency })

  // ---- validation
  const lineErr = lines.map(l => {
    const e: Partial<Record<'description' | 'qty' | 'unit' | 'discountPct' | 'taxRate', string>> = {}
    if (!l.description.trim()) e.description = 'Add a description'
    const q = num(l.qty); if (!Number.isFinite(q) || q <= 0) e.qty = 'Above 0'
    const u = num(l.unit); if (!Number.isFinite(u)) e.unit = 'Enter a price'; else if (u === 0) e.unit = 'Not zero'; else if (u < 0 && !l.credit) e.unit = 'Use a discount code for credits'
    const dp = num(l.discountPct); if (!Number.isFinite(dp) || dp < 0 || dp > 100) e.discountPct = '0 to 100'
    const tr = num(l.taxRate); if (!Number.isFinite(tr) || tr < 0 || tr > 100) e.taxRate = '0 to 100'
    return e
  })
  const schedErr = schedule.map(s => { const e: Partial<Record<'label' | 'due' | 'amount', string>> = {}; if (!s.label.trim()) e.label = 'Name it'; if (!s.due) e.due = 'Pick a date'; else if (s.due < issueDate) e.due = 'Before issue date'; const a = num(s.amount); if (!Number.isFinite(a) || a <= 0) e.amount = 'Above 0'; return e })
  const errors: Record<string, string> = {}
  if (!contactId) errors.contact = 'Choose a customer.'
  if (!lines.length) errors.lines = 'Add at least one line item.'
  else if (lineErr.some(e => Object.keys(e).length)) errors.lines = 'Fix the highlighted line items.'
  else if (totals.total <= 0) errors.lines = 'The invoice total must be greater than zero.'
  if (!issueDate) errors.issueDate = 'Pick an issue date.'
  if (!dueDate) errors.dueDate = 'Pick a due date.'
  else if (dueDate < issueDate) errors.dueDate = 'The due date is before the issue date.'
  if (schedule.length) {
    if (schedErr.some(e => Object.keys(e).length)) errors.schedule = 'Complete every instalment row.'
    else if (schedDiff !== 0) errors.schedule = `The schedule must add up to the invoice total. ${schedDiff > 0 ? `${m(schedDiff)} is not scheduled yet.` : `It is ${m(-schedDiff)} over the total.`}`
  }
  const valid = Object.keys(errors).length === 0
  const show = (k: string) => tried ? errors[k] : undefined

  // ---- actions
  const patchLine = (id: string, p: Partial<LineForm>) => setLines(ls => ls.map(l => l.id === id ? { ...l, ...p } : l))
  const move = (i: number, dir: -1 | 1) => setLines(ls => { const n = [...ls]; const j = i + dir; if (j < 0 || j >= n.length) return ls; [n[i], n[j]] = [n[j], n[i]]; return n })
  const chooseExperience = (id: string) => {
    setExperienceId(id)
    const e = experiences.find(x => x.id === id)
    if (!e) return
    setDivision(e.division)
    if (e.price) {
      const c = e.price.currency
      setCurrency(c)
      const line: LineForm = { ...blankLine(), description: e.title, unit: fixed2(e.price.amount, c) }
      setLines(ls => { const empty = ls.length === 1 && !ls[0].description.trim() && !ls[0].unit.trim(); return empty ? [line] : [...ls, line] })
      const due = e.startDate > addDays(today(), 50) ? addDays(e.startDate, -30) : addDays(today(), 14)
      setDueDate(due)
      if (e.deposit && e.deposit.currency === c && !schedule.length && e.deposit.amount < e.price.amount) {
        setSchedule([{ id: uid('sch'), label: 'Deposit', due: addDays(today(), 7), amount: fixed2(e.deposit.amount, c) }, { id: uid('sch'), label: 'Balance', due, amount: fixed2(e.price.amount - e.deposit.amount, c) }])
      }
    }
  }
  const applyCode = (id: string) => {
    const prev = discounts.find(x => x.id === code)
    let next = lines.filter(l => !l.credit)
    if (prev?.pct !== undefined) next = next.map(l => l.discountPct === String(prev.pct) ? { ...l, discountPct: '0' } : l)
    const dc = discounts.find(x => x.id === id)
    if (dc?.pct !== undefined) next = next.map(l => ({ ...l, discountPct: String(dc.pct) }))
    if (dc?.fixed) next = [...next, { ...blankLine(), description: `Discount code ${dc.code}`, unit: (-major(dc.fixed)).toFixed(2), credit: dc.id }]
    setLines(next.length ? next : [blankLine()]); setCode(id)
  }
  const splitEvenly = () => {
    const n = Math.max(2, schedule.length)
    const base = Math.floor(totals.total / n), rem = totals.total - base * n
    const start = addDays(today(), 7), span = Math.max(0, diffDays(dueDate, start))
    const rows = Array.from({ length: n }, (_, i) => schedule[i] ?? { id: uid('sch'), label: i === 0 ? 'Deposit' : i === n - 1 ? 'Balance' : `Instalment ${i + 1}`, due: addDays(start, Math.round(span * i / (n - 1))), amount: '' })
    // the remainder (a few minor units at most) goes on the last instalment so the schedule sums exactly
    setSchedule(rows.map((r, i) => ({ ...r, amount: fixed2(base + (i === n - 1 ? rem : 0), currency) })))
  }
  const fillRemainder = () => { if (!schedule.length) return; const last = schedule[schedule.length - 1]; const cur = Number.isFinite(num(last.amount)) ? toMinor(num(last.amount), currency) : 0; setSchedule(s => s.map((r, i) => i === s.length - 1 ? { ...r, amount: fixed2(Math.max(0, cur + schedDiff), currency) } : r)) }

  const save = async (status: 'draft' | 'open') => {
    setTried(true)
    if (!valid || !contactId) return
    if (status === 'open') {
      const ok = await confirm({ title: 'Issue this invoice?', body: <>It starts counting as outstanding ({m(totals.total)}). Nothing is sent to the customer and no payment link is created until Stripe is connected.</>, confirmLabel: 'Issue invoice' })
      if (!ok) return
    }
    setSaving(true)
    const dc = discounts.find(x => x.id === code)
    const fullNotes = [notes.trim(), dc ? `Discount code ${dc.code} applied.` : ''].filter(Boolean).join('\n')
    const draft: Omit<Invoice, 'id' | 'number' | 'createdAt' | 'createdBy'> = { contactId, division, experienceId: experienceId || undefined, currency, lines: invLines, issueDate, dueDate, status, schedule: invSchedule, notes: fullNotes }
    const inv = attempt(() => finance.createInvoice(draft), i => `${i.number} ${status === 'draft' ? 'saved as draft' : 'issued (demo, not sent)'}`)
    setSaving(false)
    if (inv) navigate(`/finance?tab=invoices&invoice=${inv.id}`)
  }

  const docInv = { contactId, division, experienceId: experienceId || undefined, currency, lines: invLines, issueDate, dueDate, schedule: invSchedule, notes: [notes.trim(), code ? `Discount code ${discounts.find(x => x.id === code)?.code} applied.` : ''].filter(Boolean).join('\n'), status: 'draft' as const }
  const actions = <><Btn to="/finance?tab=invoices" variant="ghost">Cancel</Btn><Btn icon="download" onClick={() => window.print()} title="Print or save the preview as PDF">Print preview</Btn><Btn perm="finance.write" onClick={() => save('draft')} disabled={saving}>Save as draft</Btn><Btn variant="primary" icon="send" perm="finance.write" onClick={() => save('open')} disabled={saving}>Issue invoice</Btn></>

  return <>
    <FinStyles /><style>{CSS}</style>
    <div className="no-print">
      <PageHeader title="New invoice" crumbs={[{ label: 'Finance', to: '/finance' }, { label: 'Invoices', to: '/finance?tab=invoices' }, { label: 'New' }]} sub="Build an invoice with a live preview. Amounts use exact minor-unit arithmetic." actions={actions} />
      <div className="fin-banner" role="note"><Icon name="shield" /><span>Nothing is sent to the customer and no payment link is created until Stripe is connected. Payments against this invoice can only be simulated in the demo.</span></div>
    </div>
    <div className="fib-grid">
      <div className="col gap16 no-print">
        <Panel title="Customer and context">
          <div className="form-grid">
            <Field label="Customer" error={show('contact')} className="full"><ContactPicker value={contactId} onChange={setContactId} size="md" placeholder="Search contacts by name or email" invalid={!!show('contact')} /></Field>
            <Field label="Division"><select className="select" value={division} onChange={e => setDivision(e.target.value as DivisionId)}>{divisions.map(d => <option key={d.id} value={d.id}>{d.name}{d.confirmed ? '' : ' (unconfirmed)'}</option>)}</select></Field>
            <Field label="Retreat or event" hint={exp ? undefined : 'Optional. Prefills a line item with its price.'}>
              <select className="select" value={experienceId} onChange={e => chooseExperience(e.target.value)}><option value="">None</option>{experiences.map(e => <option key={e.id} value={e.id}>{e.title}{e.price ? ` · ${fmtMoney(e.price)}` : ''}</option>)}</select>
            </Field>
            {exp && <div className="full small muted row wrap gap4">{fmtRange(exp.startDate, exp.endDate)} · {exp.destination} <Verified v={exp.verification} compact />{exp.price ? <span>· price {fmtMoney(exp.price)}{exp.deposit ? `, deposit ${fmtMoney(exp.deposit)}` : ''}</span> : <span>· no price set</span>}</div>}
            <Field label="Currency" hint="Line amounts are entered in this currency. Changing it does not convert them."><select className="select" value={currency} onChange={e => setCurrency(e.target.value as Currency)}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Discount code" hint={discounts.find(x => x.id === code)?.description}>
              <select className="select" value={code} onChange={e => applyCode(e.target.value)}><option value="">No code</option>{discounts.map(x => { const off = !!x.fixed && x.fixed.currency !== currency; return <option key={x.id} value={x.id} disabled={off}>{x.code} · {x.pct !== undefined ? `${x.pct}% off lines` : x.fixed ? `${fmtMoney(x.fixed)} credit${off ? ` (${x.fixed.currency} invoices only)` : ''}` : ''}</option> })}</select>
            </Field>
            <Field label="Issue date" error={show('issueDate')}><input type="date" className="input" value={issueDate} onChange={e => setIssueDate(e.target.value)} /></Field>
            <Field label="Due date" error={show('dueDate')}><input type="date" className="input" value={dueDate} min={issueDate} onChange={e => setDueDate(e.target.value)} /></Field>
          </div>
        </Panel>

        <Panel title="Line items" sub={`${currency} · per line: quantity, unit price, discount %, tax %`} actions={<Btn size="sm" icon="plus" onClick={() => setLines(ls => [...ls, blankLine()])}>Add line</Btn>}>
          {show('lines') && <div className="mb12"><Callout tone="bad">{errors.lines}</Callout></div>}
          <div className="col gap12">
            {lines.map((l, i) => { const e = tried ? lineErr[i] : {}; const il = invLines[i]; return <div key={l.id} className={cx('fib-line', l.credit && 'credit')}>
              <div className="row">
                <span className="faint xs tnum" style={{ width: 16 }}>{i + 1}</span>
                <Field className="grow" error={e.description}><input className="input" aria-label="Description" placeholder="Description" value={l.description} onChange={ev => patchLine(l.id, { description: ev.target.value })} /></Field>
                <span className="row gap4">
                  <Btn size="xs" variant="ghost" icon="chevronDown" title="Move up" disabled={i === 0} onClick={() => move(i, -1)} style={{ transform: 'rotate(180deg)' }} />
                  <Btn size="xs" variant="ghost" icon="chevronDown" title="Move down" disabled={i === lines.length - 1} onClick={() => move(i, 1)} />
                  <Btn size="xs" variant="ghost" icon="trash" title="Remove line" disabled={lines.length === 1} onClick={() => { setLines(ls => ls.filter(x => x.id !== l.id)); if (l.credit) setCode('') }} />
                </span>
              </div>
              <div className="fib-nums">
                <Field label="Qty" error={e.qty}><input className="input tnum" inputMode="decimal" value={l.qty} onChange={ev => patchLine(l.id, { qty: ev.target.value })} /></Field>
                <Field label={`Unit (${currency})`} error={e.unit}><input className="input tnum" inputMode="decimal" placeholder="0.00" value={l.unit} readOnly={!!l.credit} onChange={ev => patchLine(l.id, { unit: ev.target.value })} onBlur={() => { const n = num(l.unit); if (Number.isFinite(n)) patchLine(l.id, { unit: n.toFixed(2) }) }} /></Field>
                <Field label="Discount %" error={e.discountPct}><input className="input tnum" inputMode="decimal" value={l.discountPct} onChange={ev => patchLine(l.id, { discountPct: ev.target.value })} /></Field>
                <Field label="Tax %" error={e.taxRate}><input className="input tnum" inputMode="decimal" value={l.taxRate} onChange={ev => patchLine(l.id, { taxRate: ev.target.value })} /></Field>
                <div className="fib-amt"><span className="xs faint">Amount</span><span className="tnum strong">{m(finance.lineTotal(il))}</span>{il.taxRate > 0 && <span className="xs faint tnum">+{m(finance.lineTax(il))} tax</span>}</div>
              </div>
            </div> })}
          </div>
          <div className="fib-totals mt16">
            <div><span>Subtotal</span><span>{m(totals.subtotal)}</span></div>
            {totals.discount !== 0 && <div><span>Discount</span><span>−{m(totals.discount)}</span></div>}
            <div><span>Tax</span><span>{m(totals.tax)}</span></div>
            <div className="t"><span>Total</span><span>{m(totals.total)}</span></div>
          </div>
        </Panel>

        <Panel title="Deposits and instalments" sub="Optional. Leave empty for a single payment due on the due date." actions={<span className="row gap4"><Btn size="sm" onClick={splitEvenly} disabled={totals.total <= 0}>Split evenly</Btn><Btn size="sm" icon="plus" onClick={() => setSchedule(s => [...s, { id: uid('sch'), label: s.length ? `Instalment ${s.length + 1}` : 'Deposit', due: s.length ? dueDate : addDays(today(), 7), amount: '' }])}>Add instalment</Btn></span>}>
          {schedule.length ? <div className="col">
            {schedule.map((s, i) => { const e = tried ? schedErr[i] : {}; return <div key={s.id} className="fib-sched">
              <Field error={e.label}><input className="input" aria-label="Instalment label" value={s.label} onChange={ev => setSchedule(x => x.map(r => r.id === s.id ? { ...r, label: ev.target.value } : r))} /></Field>
              <Field error={e.due}><input type="date" className="input" aria-label="Due" value={s.due} onChange={ev => setSchedule(x => x.map(r => r.id === s.id ? { ...r, due: ev.target.value } : r))} /></Field>
              <Field error={e.amount}><input className="input tnum" inputMode="decimal" aria-label={`Amount (${currency})`} placeholder="0.00" style={{ textAlign: 'right' }} value={s.amount} onChange={ev => setSchedule(x => x.map(r => r.id === s.id ? { ...r, amount: ev.target.value } : r))} onBlur={() => { const n = num(s.amount); if (Number.isFinite(n)) setSchedule(x => x.map(r => r.id === s.id ? { ...r, amount: n.toFixed(2) } : r)) }} /></Field>
              <Btn size="xs" variant="ghost" icon="trash" title="Remove instalment" onClick={() => setSchedule(x => x.filter(r => r.id !== s.id))} />
            </div> })}
            <div className={cx('fib-check', schedDiff === 0 ? 'ok' : 'off')}>
              <span>Scheduled {m(schedSum)} of {m(totals.total)}</span>
              <span className="strong">{schedDiff === 0 ? 'Matches the total' : schedDiff > 0 ? `${m(schedDiff)} unscheduled` : `${m(-schedDiff)} over`}</span>
              {schedDiff !== 0 && <Btn size="xs" onClick={fillRemainder}>Adjust last instalment</Btn>}
            </div>
            {show('schedule') && <Callout tone="bad">{errors.schedule}</Callout>}
          </div> : <div className="small faint">No schedule. The full {m(totals.total)} is due on {fmtDate(dueDate, { year: true })}.</div>}
        </Panel>

        <Panel title="Notes">
          <Field hint="Shown on the invoice. The demonstration notice is always added."><textarea className="textarea" value={notes} onChange={e => setNotes(e.target.value)} placeholder="For example: Thank you for joining us. Reply to this email with any questions." /></Field>
        </Panel>

        {tried && !valid && <Callout tone="bad">Some details need attention before this invoice can be saved.</Callout>}
        <div className="row wrap" style={{ justifyContent: 'flex-end' }}>{actions}</div>
      </div>

      <div className="fib-preview">
        <div className="row between mb8 no-print"><span className="eyebrow">Live preview</span><span className="xs faint">Exactly as printed</span></div>
        <InvoiceDocument inv={docInv} preview />
      </div>
    </div>
  </>
}

function clampPct(n: number) { return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0 }

const CSS = `
.fib-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; align-items: start }
.fib-preview { position: sticky; top: calc(var(--top) + 12px) }
@media (max-width: 1180px) { .fib-grid { grid-template-columns: minmax(0, 1fr) } .fib-preview { position: static } }
.fib-line { border: 1px solid var(--line); border-radius: var(--r); padding: 10px; background: var(--surface) }
.fib-line.credit { background: var(--gold-soft) }
.fib-line .field { margin: 0 }
.fib-nums { display: grid; grid-template-columns: 70px minmax(0, 1.3fr) 90px 80px minmax(110px, 1fr); gap: 8px; margin-top: 8px; align-items: start; padding-left: 24px }
.fib-nums .input { text-align: right }
.fib-amt { display: flex; flex-direction: column; align-items: flex-end; justify-content: center; min-height: 52px }
@media (max-width: 640px) { .fib-nums { grid-template-columns: repeat(2, minmax(0, 1fr)); padding-left: 0 } .fib-amt { grid-column: 1 / -1; flex-direction: row; justify-content: space-between; align-items: center; min-height: 0 } }
.fib-totals { margin-left: auto; max-width: 300px; font-variant-numeric: tabular-nums }
.fib-totals > div { display: flex; justify-content: space-between; padding: 3px 0; color: var(--text-2) }
.fib-totals .t { color: var(--text); font-weight: 600; font-size: 15px; border-top: 1px solid var(--line-2); margin-top: 4px; padding-top: 7px }
.fib-sched { display: grid; grid-template-columns: minmax(0, 1.2fr) 150px minmax(0, 1fr) 32px; gap: 8px; align-items: start }
.fib-sched .field { margin: 0 }
@media (max-width: 640px) { .fib-sched { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 32px } .fib-sched > :first-child { grid-column: 1 / -1 } }
.fib-check { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; padding: 8px 10px; border-radius: var(--r); font-size: 12.5px; font-variant-numeric: tabular-nums }
.fib-check.ok { background: var(--ok-soft); color: var(--ok) } .fib-check.off { background: var(--warn-soft); color: var(--warn) }
@media print { .fib-grid { display: block } .fib-preview { position: static } }
`
