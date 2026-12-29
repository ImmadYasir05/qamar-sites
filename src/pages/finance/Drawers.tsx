// Invoice and payment drawers plus the simulated payment and refund dialogs.
import { useEffect, useState } from 'react'
import type { Invoice, Payment, PaymentMethod } from '@/data/types'
import { useDB } from '@/data/db'
import { setQuery } from '@/lib/router'
import { fmtMoney, fmtDate, fmtDateTime, toMinor, major, fullName, dateInTz, diffDays, today } from '@/lib/format'
import { core, finance } from '@/services'
import { A, Btn, Callout, confirm, attempt, toast, Drawer, Field, KV, Modal, Simulated, Status, DivTag, Empty } from '@/ui/kit'
import { ContactLink, ExperienceLink } from '@/ui/records'
import { InvoiceDocument, printInvoice } from './InvoiceDocument'
import { KIND_LABEL, METHOD_LABEL, paymentRemaining } from './shared'

const METHODS: PaymentMethod[] = ['stripe-link', 'bank-transfer', 'zelle', 'cash', 'card']

// ------------------------------------------------------------ record simulated payment
export function RecordPaymentModal({ invoiceId, open, onClose }: { invoiceId?: string; open: boolean; onClose: () => void }) {
  const info = useDB(d => {
    const inv = d.invoices.find(i => i.id === invoiceId)
    if (!inv) return null
    const sched = finance.scheduleState(inv, d)
    const next = sched.find(s => !s.paid)
    const balance = finance.invoiceBalance(inv, d)
    const paid = finance.invoicePaid(inv, d)
    const exp = d.experiences.find(e => e.id === inv.experienceId)
    const contact = d.contacts.find(c => c.id === inv.contactId)
    return { inv, next, balance, paid, exp, contact }
  }, [invoiceId])
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('stripe-link')
  const [err, setErr] = useState<string>()
  useEffect(() => {
    if (!open || !info) return
    const def = info.next ? Math.min(info.balance, info.next.amount - info.next.covered) : info.balance
    setAmount(def > 0 ? major({ amount: def, currency: info.inv.currency }).toFixed(2) : ''); setMethod('stripe-link'); setErr(undefined)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, invoiceId])
  if (!info) return null
  const { inv, next, balance, paid, exp, contact } = info
  const cur = inv.currency
  const submit = () => {
    const n = Number(amount)
    if (!amount.trim() || !Number.isFinite(n) || n <= 0) return setErr('Enter an amount greater than zero.')
    const minor = toMinor(n, cur)
    if (minor > balance) return setErr(`The balance is ${fmtMoney({ amount: balance, currency: cur })}. Record at most that.`)
    const kind: Payment['kind'] = paid === 0 && minor >= balance ? 'full' : paid === 0 && inv.schedule.length > 1 ? 'deposit' : 'instalment'
    const label = next && minor === next.amount - next.covered ? next.label : kind === 'full' ? 'Payment in full' : 'Payment'
    const r = attempt(() => finance.recordSimulatedPayment({ contactId: inv.contactId, invoiceId: inv.id, division: inv.division, experienceId: inv.experienceId, amount: { amount: minor, currency: cur }, method, kind, description: `${label}: ${exp?.title ?? inv.number}` }), p => `Simulated payment ${p.reference} recorded`)
    if (r) onClose()
  }
  return <Modal open={open} onClose={onClose} title="Record simulated payment" sub={`${inv.number} · ${contact ? fullName(contact) : 'Customer'}`}
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="finance.write" onClick={submit} disabled={balance <= 0}>Record simulated payment</Btn></>}>
    <div className="col gap12">
      <Callout tone="warn">This records a <strong>simulated</strong> payment in the demonstration. No card is charged, no money moves and nothing is sent to the customer. In production, payment status comes only from verified Stripe webhooks.</Callout>
      <div className="fin-kpi">
        <div><div className="k">Invoice total</div><div className="v">{fmtMoney({ amount: finance.invoiceTotals(inv).total, currency: cur })}</div></div>
        <div><div className="k">Paid so far</div><div className="v">{fmtMoney({ amount: paid, currency: cur })}</div></div>
        <div><div className="k">Balance</div><div className="v">{fmtMoney({ amount: balance, currency: cur })}</div></div>
      </div>
      <div className="form-grid">
        <Field label={`Amount (${cur})`} error={err} hint={next ? `Next instalment: ${next.label}, due ${fmtDate(next.due, { year: true })}` : 'Defaults to the remaining balance'}>
          <input className="input tnum" inputMode="decimal" value={amount} onChange={e => { setAmount(e.target.value); setErr(undefined) }} style={{ textAlign: 'right' }} />
        </Field>
        <Field label="Method" hint="No card details are collected or stored.">
          <select className="select" value={method} onChange={e => setMethod(e.target.value as PaymentMethod)}>{METHODS.map(m => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}</select>
        </Field>
      </div>
      <div className="row wrap gap4">
        {next && next.amount - next.covered !== balance && <button type="button" className="chip" onClick={() => setAmount(major({ amount: next.amount - next.covered, currency: cur }).toFixed(2))}>Next instalment {fmtMoney({ amount: next.amount - next.covered, currency: cur })}</button>}
        {balance > 0 && <button type="button" className="chip" onClick={() => setAmount(major({ amount: balance, currency: cur }).toFixed(2))}>Full balance {fmtMoney({ amount: balance, currency: cur })}</button>}
      </div>
    </div>
  </Modal>
}

// ------------------------------------------------------------ invoice drawer
export function InvoiceDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const data = useDB(d => {
    const inv = d.invoices.find(i => i.id === id)
    if (!inv) return null
    const payments = d.payments.filter(p => p.invoiceId === id)
    return { inv, status: finance.invoiceStatus(inv, d), schedule: finance.scheduleState(inv, d), payments, refunds: d.refunds.filter(r => payments.some(p => p.id === r.paymentId)), paid: finance.invoicePaid(inv, d), balance: finance.invoiceBalance(inv, d), totals: finance.invoiceTotals(inv) }
  }, [id])
  const [pay, setPay] = useState(false)
  useEffect(() => { if (data) core.trackRecent('invoice', id, data.inv.number, `/finance?tab=invoices&invoice=${id}`) // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, !!data])
  if (!data) return <Drawer open onClose={onClose} title="Invoice not found"><Empty title="This invoice no longer exists" body="It may have been removed when the demo was reset." icon="file" /></Drawer>
  const { inv, status, schedule, payments, refunds, paid, balance, totals } = data
  const m = (a: number) => fmtMoney({ amount: a, currency: inv.currency })
  const next = schedule.find(s => !s.paid)
  const nextDue = next?.due ?? (balance > 0 ? inv.dueDate : undefined)
  const voidIt = async () => {
    const ok = await confirm({ title: `Void ${inv.number}?`, body: <>A void invoice no longer counts as outstanding. {payments.length > 0 && <>Its {payments.length} simulated payment{payments.length > 1 ? 's stay' : ' stays'} on record. </>}This is a demonstration record; nothing is sent to the customer.</>, confirmLabel: 'Void invoice', danger: true })
    if (!ok) return
    const prev = inv.status
    if (attempt(() => { finance.updateInvoice(inv.id, { status: 'void' }); return true })) toast(`${inv.number} voided`, { action: { label: 'Undo', onClick: () => attempt(() => finance.updateInvoice(inv.id, { status: prev }), 'Void undone') } })
  }
  const issue = async () => {
    const ok = await confirm({ title: `Issue ${inv.number}?`, body: 'The invoice moves from draft to open and starts counting as outstanding. Nothing is sent to the customer and no payment link is created until Stripe is connected.', confirmLabel: 'Issue invoice' })
    if (ok) attempt(() => finance.updateInvoice(inv.id, { status: 'open' }), `${inv.number} issued (demo, not sent)`)
  }
  return <Drawer open onClose={onClose} wide title={<span className="row">{inv.number}<Status value={status} /></span>} sub={<>{fmtMoney({ amount: totals.total, currency: inv.currency })} · issued {fmtDate(inv.issueDate, { year: true })}</>}
    actions={<Btn size="sm" icon="download" onClick={printInvoice} title="Print or save as PDF">Print</Btn>}
    footer={<div className="row wrap">
      {inv.status === 'draft' && <Btn variant="primary" perm="finance.write" icon="send" onClick={issue}>Issue draft</Btn>}
      {status !== 'void' && balance > 0 && <Btn variant={inv.status === 'draft' ? 'default' : 'primary'} perm="finance.write" icon="wallet" onClick={() => setPay(true)}>Record simulated payment</Btn>}
      <span className="grow" />
      {status !== 'void' && <Btn variant="danger" perm="finance.write" onClick={voidIt}>Mark as void</Btn>}
    </div>}>
    <div className="no-print col gap12 mb16">
      <div className="fin-kpi">
        <div><div className="k">Total</div><div className="v">{m(totals.total)}</div></div>
        <div><div className="k">Paid <Simulated /></div><div className="v">{m(paid)}</div></div>
        <div><div className="k">Balance</div><div className="v" style={{ color: balance > 0 && status === 'overdue' ? 'var(--bad)' : undefined }}>{m(Math.max(0, balance))}</div></div>
        <div><div className="k">Next due</div><div className="v" style={{ fontSize: 14 }}>{nextDue && status !== 'void' ? <>{fmtDate(nextDue, { year: true })}{nextDue < today() && <span className="fin-sub"> · {diffDays(today(), nextDue)}d overdue</span>}</> : '—'}</div></div>
      </div>
      <div className="row wrap gap12 small"><span className="row gap4"><span className="faint">Customer</span><ContactLink id={inv.contactId} noAvatar /></span><span className="row gap4"><span className="faint">Division</span><DivTag id={inv.division} /></span>{inv.experienceId && <span className="row gap4"><span className="faint">Experience</span><ExperienceLink id={inv.experienceId} /></span>}</div>
      {status === 'void' && <Callout>This invoice is void. It is kept for the record and excluded from outstanding balances.</Callout>}
      {inv.status === 'draft' && <Callout tone="info">Draft. Not counted as outstanding until issued. Nothing is sent to the customer and no payment link exists until Stripe is connected.</Callout>}
      {payments.length > 0 && <div className="small"><span className="faint">Linked payments: </span>{payments.map((p, i) => <span key={p.id}>{i > 0 && ', '}<A to={`/finance?tab=transactions&pay=${p.id}`}>{p.reference}</A></span>)}</div>}
    </div>
    <InvoiceDocument inv={{ ...inv, status }} schedule={schedule} payments={payments} refunds={refunds} />
    <RecordPaymentModal invoiceId={inv.id} open={pay} onClose={() => setPay(false)} />
  </Drawer>
}

// ------------------------------------------------------------ payment drawer + simulated refund
export function PaymentDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const data = useDB(d => {
    const p = d.payments.find(x => x.id === id)
    if (!p) return null
    return { p, refunds: d.refunds.filter(r => r.paymentId === id), invoice: d.invoices.find(i => i.id === p.invoiceId), remaining: paymentRemaining(p, d), by: core.userName(p.recordedBy, d), net: finance.netPayment(p, d) }
  }, [id])
  const [refund, setRefund] = useState(false)
  if (!data) return <Drawer open onClose={onClose} title="Payment not found"><Empty title="This payment no longer exists" icon="wallet" /></Drawer>
  const { p, refunds, invoice, remaining, by, net } = data
  const refundable = remaining > 0 && (p.status === 'succeeded' || p.status === 'partially-refunded')
  return <Drawer open onClose={onClose} title={<span className="row">{p.reference}<Simulated /></span>} sub={`${fmtMoney(p.amount)} · ${fmtDateTime(p.at)}`}
    footer={<div className="row"><Btn perm="finance.write" icon="undo" disabled={!refundable} title={!refundable ? 'Nothing left to refund on this payment' : undefined} onClick={() => setRefund(true)}>Simulate refund</Btn>{invoice && <Btn variant="ghost" className="end" onClick={() => setQuery({ tab: 'invoices', pay: undefined, status: undefined, kind: undefined, method: undefined, invoice: invoice.id })}>Open invoice {invoice.number}</Btn>}</div>}>
    <div className="col gap16">
      <Callout>Simulated payment recorded for the demonstration. No real money moved. Production status would come only from a verified Stripe webhook.</Callout>
      <KV items={[
        ['Status', <Status value={p.status} />],
        ['Amount', <span className="tnum strong">{fmtMoney(p.amount)}</span>],
        ['Net of refunds', <span className="tnum">{fmtMoney(net)}</span>],
        ['Customer', <ContactLink id={p.contactId} noAvatar />],
        ['Description', p.description],
        ['Division', <DivTag id={p.division} />],
        ['Experience', p.experienceId ? <ExperienceLink id={p.experienceId} /> : <span className="faint">—</span>],
        ['Product', KIND_LABEL[p.kind]],
        ['Method', METHOD_LABEL[p.method]],
        ['Date', fmtDateTime(p.at)],
        ['Recorded by', by],
        ['Invoice', invoice ? <A to={`/finance?tab=invoices&invoice=${invoice.id}`}>{invoice.number}</A> : <span className="faint">Not linked</span>],
      ]} />
      <div>
        <div className="section-title">Refunds<span className="faint end xs">{refunds.length ? `${fmtMoney({ amount: p.amount.amount - remaining, currency: p.amount.currency })} refunded` : ''}</span></div>
        {refunds.length ? <div className="divide panel">{refunds.map(r => <div key={r.id} className="list-row"><div className="grow"><div>{r.reason}</div><div className="xs faint">{fmtDateTime(r.at)} · {core.userName(r.by)}</div></div><Simulated /><span className="tnum strong">−{fmtMoney(r.amount)}</span></div>)}</div> : <div className="small faint">No refunds on this payment.</div>}
      </div>
    </div>
    <RefundModal payment={p} remaining={remaining} open={refund} onClose={() => setRefund(false)} />
  </Drawer>
}

function RefundModal({ payment: p, remaining, open, onClose }: { payment: Payment; remaining: number; open: boolean; onClose: () => void }) {
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [err, setErr] = useState<{ amount?: string; reason?: string }>({})
  useEffect(() => { if (open) { setAmount(major({ amount: remaining, currency: p.amount.currency }).toFixed(2)); setReason(''); setErr({}) } }, [open, remaining, p.amount.currency])
  const cur = p.amount.currency
  const submit = async () => {
    const n = Number(amount), e: typeof err = {}
    if (!amount.trim() || !Number.isFinite(n) || n <= 0) e.amount = 'Enter an amount greater than zero.'
    else if (toMinor(n, cur) > remaining) e.amount = `At most ${fmtMoney({ amount: remaining, currency: cur })} can be refunded.`
    if (!reason.trim()) e.reason = 'Add a short reason for the record.'
    setErr(e); if (e.amount || e.reason) return
    const money = { amount: toMinor(n, cur), currency: cur }
    const ok = await confirm({ title: `Simulate a refund of ${fmtMoney(money)}?`, body: 'This records a simulated refund in the demonstration only. No money is returned to the customer and nothing is sent. In production, refunds are issued in Stripe and confirmed by webhook.', confirmLabel: 'Record simulated refund' })
    if (!ok) return
    if (attempt(() => { finance.simulateRefund(p.id, money, reason.trim()); return true }, 'Simulated refund recorded')) onClose()
  }
  return <Modal open={open} onClose={onClose} title="Simulate refund" sub={`${p.reference} · paid ${fmtMoney(p.amount)} on ${fmtDate(dateInTz(p.at), { year: true })}`}
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="finance.write" onClick={submit}>Continue</Btn></>}>
    <div className="col gap12">
      <Callout tone="warn">Refunds are in the original payment currency ({cur}). Up to {fmtMoney({ amount: remaining, currency: cur })} remains refundable.</Callout>
      <Field label={`Amount (${cur})`} error={err.amount}><input className="input tnum" inputMode="decimal" style={{ textAlign: 'right' }} value={amount} onChange={e => setAmount(e.target.value)} /></Field>
      <Field label="Reason" error={err.reason}><input className="input" value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: could no longer attend" /></Field>
    </div>
  </Modal>
}

export type { Invoice }
