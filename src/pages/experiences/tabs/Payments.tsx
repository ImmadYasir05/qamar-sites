import { useState } from 'react'
import type { Experience, Invoice, Payment } from '@/data/types'
import { useDB } from '@/data/db'
import { finance, core } from '@/services'
import { Btn, Status, Badge, Modal, Field, Callout, A, Simulated, Panel, Empty, When, DataTable, attempt, toast, type Column } from '@/ui/kit'
import { ContactLink } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { fmtDate, fmtMoney, fmtMoneyList, byCurrency, fullName, today, addDays, major, toMinor, relDay, cx } from '@/lib/format'
import { NoAccess, MoneyInput } from '../shared'

const METHOD_LABEL: Record<Payment['method'], string> = { 'stripe-link': 'Stripe payment link', card: 'Card', 'bank-transfer': 'Bank transfer', cash: 'Cash', zelle: 'Zelle' }

export function PaymentsTab({ e }: { e: Experience }) {
  const canRead = useDB(d => core.can('finance.read', d))
  const [paying, setPaying] = useState<string | null>(null)
  const data = useDB(d => {
    const invs = d.invoices.filter(i => i.experienceId === e.id && i.status !== 'void').map(inv => {
      const sched = finance.scheduleState(inv, d)
      return { inv, c: d.contacts.find(c => c.id === inv.contactId), total: finance.invoiceTotals(inv).total, paid: finance.invoicePaid(inv, d), balance: finance.invoiceBalance(inv, d), status: finance.invoiceStatus(inv, d), sched, next: sched.find(s => !s.paid) }
    })
    const pars = d.participants.filter(p => p.experienceId === e.id && p.status !== 'cancelled')
    const noInvoice = pars.filter(p => !invs.some(i => i.inv.contactId === p.contactId)).map(p => ({ p, c: d.contacts.find(c => c.id === p.contactId) }))
    const pays = d.payments.filter(p => p.experienceId === e.id).sort((a, b) => b.at.localeCompare(a.at))
    return { invs, noInvoice, pays, refunds: d.refunds }
  }, [e.id])
  if (!canRead) return <NoAccess perm="finance.read" what="Retreat payments" />
  const billed = byCurrency(data.invs.map(i => ({ amount: i.total, currency: i.inv.currency })))
  const received = byCurrency(data.pays.filter(p => p.status === 'succeeded' || p.status === 'partially-refunded').map(p => p.amount))
  const outstanding = byCurrency(data.invs.filter(i => i.balance > 0).map(i => ({ amount: i.balance, currency: i.inv.currency })))
  const overdue = data.invs.filter(i => i.status === 'overdue')
  const upcoming = data.invs.flatMap(i => i.sched.filter(s => !s.paid).map(s => ({ ...s, inv: i.inv, c: i.c }))).sort((a, b) => a.due.localeCompare(b.due))

  const draftInvoice = (contactId: string) => {
    if (!e.price) { toast('Set a price in Edit details first.', { tone: 'bad' }); return }
    const dep = e.deposit?.amount ?? 0, total = e.price.amount
    const finalDue = addDays(e.startDate, -30) > addDays(today(), 14) ? addDays(e.startDate, -30) : addDays(today(), 14)
    const schedule = [...(dep ? [{ id: `sch_${Date.now()}_d`, label: 'Deposit', due: addDays(today(), 7), amount: dep }] : []), { id: `sch_${Date.now()}_b`, label: 'Final balance', due: finalDue, amount: total - dep }]
    const inv = attempt(() => finance.createInvoice({ contactId, division: e.division, experienceId: e.id, currency: e.price!.currency, lines: [{ id: `ln_${Date.now()}`, description: `${e.title} (demo price)`, quantity: 1, unit: total, discountPct: 0, taxRate: 0 }], issueDate: today(), dueDate: finalDue, status: 'open', schedule, notes: 'Demonstration invoice. Not a real request for payment.' }))
    if (inv) toast(`Invoice ${inv.number} drafted with a deposit and final balance. A real payment link needs the Stripe integration.`)
  }

  const columns: Column<typeof data.invs[number]>[] = [
    { key: 'who', header: 'Participant', sort: r => fullName(r.c), render: r => <ContactLink id={r.inv.contactId} sub={r.inv.number} /> },
    { key: 'sched', header: 'Instalments', render: r => <div className="row gap4 wrap">{r.sched.map(s => <span key={s.id} className="chip" title={`${s.label} · due ${fmtDate(s.due, { year: true })} · ${fmtMoney({ amount: s.amount, currency: r.inv.currency })}${s.paid ? ' · paid' : s.covered ? ` · ${fmtMoney({ amount: s.covered, currency: r.inv.currency })} paid` : ''}`}
      style={{ background: s.paid ? 'var(--ok-soft)' : s.overdue ? 'var(--bad-soft)' : undefined, color: s.paid ? 'var(--ok)' : s.overdue ? 'var(--bad)' : undefined, borderColor: 'transparent' }}>
      {s.paid ? <Icon name="check" size={11} /> : s.overdue ? <Icon name="warn" size={11} /> : <Icon name="clock" size={11} />}{s.label.replace('Instalment ', 'Inst. ')}</span>)}</div> },
    { key: 'total', header: 'Total', num: true, sort: r => r.total, render: r => <span className="tnum">{fmtMoney({ amount: r.total, currency: r.inv.currency })}</span> },
    { key: 'paid', header: 'Received', num: true, sort: r => r.paid, render: r => <span className="tnum">{fmtMoney({ amount: r.paid, currency: r.inv.currency })}</span> },
    { key: 'bal', header: 'Balance', num: true, sort: r => r.balance, render: r => <span className={cx('tnum', r.balance > 0 && 'strong')}>{fmtMoney({ amount: Math.max(0, r.balance), currency: r.inv.currency })}</span> },
    { key: 'next', header: 'Next due', sort: r => r.next?.due ?? '9', render: r => r.next ? <span className="small tnum" style={{ color: r.next.overdue ? 'var(--bad)' : undefined }}>{fmtDate(r.next.due)}<span className="faint"> · {r.next.label}</span></span> : <span className="faint small">Paid in full</span> },
    { key: 'status', header: 'Status', sort: r => r.status, render: r => <Status value={r.status} /> },
    { key: 'act', header: '', render: r => <div className="row gap4" style={{ justifyContent: 'flex-end' }}>{r.balance > 0 && <Btn size="xs" perm="finance.write" onClick={() => setPaying(r.inv.id)}>Record payment</Btn>}<A to={`/finance?tab=invoices&invoice=${r.inv.id}`} className="btn ghost xs" title="Open invoice">Invoice</A></div> },
  ]

  return <div className="col gap16">
    <div className="stats">
      <div className="stat"><div className="k">Billed</div><div className="v" style={{ fontSize: 18 }}>{fmtMoneyList(billed)}</div><div className="d">{data.invs.length} invoices</div></div>
      <div className="stat"><div className="k">Received <Simulated /></div><div className="v" style={{ fontSize: 18, color: 'var(--ok)' }}>{fmtMoneyList(received)}</div><div className="d">{data.pays.length} payments</div></div>
      <div className="stat"><div className="k">Outstanding</div><div className="v" style={{ fontSize: 18 }}>{fmtMoneyList(outstanding)}</div><div className="d">{upcoming.length} instalments still to come</div></div>
      <div className="stat"><div className="k">Overdue</div><div className="v" style={{ fontSize: 18, color: overdue.length ? 'var(--bad)' : undefined }}>{overdue.length}</div><div className="d">{overdue.length ? fmtMoneyList(byCurrency(overdue.map(o => ({ amount: o.balance, currency: o.inv.currency })))) : 'Nothing overdue'}</div></div>
    </div>
    <div className="row wrap gap8">
      <span className="small muted">Amounts stay in their invoice currency. Every payment here is simulated; production status comes only from verified Stripe webhooks.</span>
      <span className="grow" />
      <Btn size="sm" icon="plus" variant="primary" perm="finance.write" disabled={!data.invs.some(i => i.balance > 0)} onClick={() => setPaying(data.invs.find(i => i.status === 'overdue')?.inv.id ?? data.invs.find(i => i.balance > 0)?.inv.id ?? null)}>Record simulated payment</Btn>
    </div>

    {data.noInvoice.length > 0 && <Callout tone="info"><div className="strong">{data.noInvoice.length} participant{data.noInvoice.length === 1 ? ' has' : 's have'} no invoice yet</div>
      <div className="col gap4 mt8">{data.noInvoice.map(({ p, c }) => <div key={p.id} className="row gap8"><span className="grow">{fullName(c)}<span className="faint"> · joined {relDay(p.joinedAt.slice(0, 10))}</span></span><Btn size="xs" perm="finance.write" onClick={() => draftInvoice(p.contactId)}>Create invoice{e.price ? ` · ${fmtMoney(e.price)}` : ''}</Btn></div>)}</div>
      <div className="xs faint mt8">Creates a demo invoice with a deposit and final balance from the retreat price. Nothing is sent.</div></Callout>}

    <DataTable rows={data.invs} rowKey={r => r.inv.id} columns={columns} initialSort={{ key: 'next', dir: 1 }}
      empty={<Empty icon="receipt" title="No invoices for this experience" body="Invoices appear here when participants are billed." />}
      mobileCard={r => <div>
        <div className="row between gap8"><span className="strong">{fullName(r.c)}</span><Status value={r.status} /></div>
        <div className="kv"><span>{r.inv.number}</span><span>{fmtMoney({ amount: r.paid, currency: r.inv.currency })} of {fmtMoney({ amount: r.total, currency: r.inv.currency })}</span>{r.next && <span style={{ color: r.next.overdue ? 'var(--bad)' : undefined }}>Next: {r.next.label} {fmtDate(r.next.due)}</span>}</div>
        {r.balance > 0 && <div className="mt8"><Btn size="sm" perm="finance.write" onClick={() => setPaying(r.inv.id)}>Record simulated payment</Btn></div>}
      </div>} />

    <div className="grid g2">
      <Panel title="Upcoming instalments" sub="Allocated in order across each invoice's schedule" tight>
        {upcoming.length ? <div className="divide">{upcoming.slice(0, 10).map(s => <div key={s.inv.id + s.id} className="list-row">
          <span className="tnum strong small" style={{ width: 58, flex: 'none', color: s.overdue ? 'var(--bad)' : undefined }}>{fmtDate(s.due)}</span>
          <span className="grow small ellipsis">{fullName(s.c)}<span className="faint"> · {s.label}</span></span>
          {s.overdue && <Badge tone="bad">Overdue</Badge>}
          <span className="tnum small">{fmtMoney({ amount: s.amount - s.covered, currency: s.inv.currency })}</span>
        </div>)}{upcoming.length > 10 && <div className="list-row xs faint">and {upcoming.length - 10} more</div>}</div> : <div className="panel-b small faint">Nothing left to collect.</div>}
      </Panel>
      <Panel title="Payments received" sub="Simulated records only" tight>
        {data.pays.length ? <div className="divide">{data.pays.slice(0, 10).map(p => <div key={p.id} className="list-row">
          <Icon name="wallet" style={{ color: p.status === 'refunded' ? 'var(--text-3)' : 'var(--ok)' }} />
          <span className="grow small ellipsis"><span className="strong">{fmtMoney(p.amount)}</span> <span className="faint">· {p.description} · {METHOD_LABEL[p.method]}</span></span>
          {p.status !== 'succeeded' && <Status value={p.status} />}
          <span className="xs faint"><When iso={p.at} /></span>
        </div>)}</div> : <div className="panel-b small faint">No payments yet.</div>}
      </Panel>
    </div>

    {paying && <RecordPaymentModal e={e} invoices={data.invs.filter(i => i.balance > 0)} initial={paying} onClose={() => setPaying(null)} />}
  </div>
}

type InvRow = { inv: Invoice; c?: { firstName: string; lastName: string }; balance: number; sched: ReturnType<typeof finance.scheduleState>; next?: ReturnType<typeof finance.scheduleState>[number] }
function RecordPaymentModal({ e, invoices, initial, onClose }: { e: Experience; invoices: InvRow[]; initial: string; onClose: () => void }) {
  const [invId, setInvId] = useState(initial)
  const r = invoices.find(i => i.inv.id === invId)
  const nextAmt = (x?: InvRow) => x?.next ? x.next.amount - x.next.covered : x?.balance ?? 0
  const [amount, setAmount] = useState(() => String(major({ amount: nextAmt(invoices.find(i => i.inv.id === initial)), currency: invoices.find(i => i.inv.id === initial)?.inv.currency ?? 'USD' })))
  const [method, setMethod] = useState<Payment['method']>('stripe-link')
  const cur = r?.inv.currency ?? 'USD'
  const minor = toMinor(Number(amount) || 0, cur)
  const err = !r ? 'Choose an invoice' : !(minor > 0) ? 'Enter an amount' : minor > r.balance ? `At most ${fmtMoney({ amount: r.balance, currency: cur })} is outstanding` : ''
  const pickInv = (id: string) => { setInvId(id); const x = invoices.find(i => i.inv.id === id); setAmount(String(major({ amount: nextAmt(x), currency: x?.inv.currency ?? 'USD' }))) }
  const save = () => {
    if (err || !r) return
    const label = r.next?.label ?? 'Payment'
    const kind: Payment['kind'] = minor >= r.balance && r.sched.every(s => s.covered === 0) ? 'full' : /deposit/i.test(label) ? 'deposit' : 'instalment'
    const ok = attempt(() => finance.recordSimulatedPayment({ contactId: r.inv.contactId, invoiceId: r.inv.id, division: e.division, experienceId: e.id, amount: { amount: minor, currency: cur }, method, kind, description: `${label}: ${e.title}` }), `Simulated payment of ${fmtMoney({ amount: minor, currency: cur })} recorded. No money moved.`)
    if (ok) onClose()
  }
  return <Modal open onClose={onClose} title="Record simulated payment" sub="For the demonstration only. No card is charged and no money moves."
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="finance.write" disabled={!!err} onClick={save}>Record simulated payment</Btn></>}>
    <div className="col gap12">
      <Field label="Invoice"><select className="select" value={invId} onChange={ev => pickInv(ev.target.value)}>{invoices.map(i => <option key={i.inv.id} value={i.inv.id}>{fullName(i.c)} · {i.inv.number} · {fmtMoney({ amount: i.balance, currency: i.inv.currency })} due</option>)}</select></Field>
      {r && <div className="panel"><div className="panel-b col gap4">{r.sched.map(s => <div key={s.id} className="row between small"><span style={{ color: s.overdue ? 'var(--bad)' : undefined }}>{s.paid ? <Icon name="check" size={12} style={{ color: 'var(--ok)', verticalAlign: -2 }} /> : s.id === r.next?.id ? <Icon name="chevron" size={12} style={{ verticalAlign: -2 }} /> : <span style={{ display: 'inline-block', width: 12 }} />} {s.label} <span className="faint">· due {fmtDate(s.due, { year: true })}</span></span><span className={cx('tnum', s.paid && 'faint')}>{fmtMoney({ amount: s.amount, currency: cur })}{s.covered > 0 && !s.paid && <span className="faint"> ({fmtMoney({ amount: s.covered, currency: cur })} paid)</span>}</span></div>)}</div></div>}
      <div className="form-grid">
        <Field label="Amount" error={err && r ? err : undefined} hint={r?.next ? `Defaults to the next unpaid instalment: ${r.next.label}` : undefined}><MoneyInput currency={cur} value={amount} onChange={setAmount} invalid={!!err && !!r} /></Field>
        <Field label="Method"><select className="select" value={method} onChange={ev => setMethod(ev.target.value as Payment['method'])}>{Object.entries(METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      </div>
      <Callout tone="warn"><b>Simulated.</b> In production, payment status comes only from verified Stripe webhooks on the server. The browser can never mark a live payment as paid. Recording this ticks the participant's deposit or balance checklist item.</Callout>
    </div>
  </Modal>
}
