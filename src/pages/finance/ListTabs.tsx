// Transactions, Invoices, Outstanding and Refunds tabs.
import { useState } from 'react'
import type { Invoice, Payment } from '@/data/types'
import { useDB } from '@/data/db'
import { setQuery } from '@/lib/router'
import { fmtMoney, fmtDate, dateInTz, diffDays, today, fullName, relDay } from '@/lib/format'
import { core, finance } from '@/services'
import { Btn, DataTable, DivTag, Simulated, Status, Modal, Callout, Empty, Panel, type Column } from '@/ui/kit'
import { ContactLink, ExperienceLink, EmailPreview } from '@/ui/records'
import { RecordPaymentModal } from './Drawers'
import { type Filters, filterPayments, PerCurrency, KIND_LABEL, METHOD_LABEL, exportCsv, plain, inPeriod } from './shared'

// ------------------------------------------------------------ transactions
export function TransactionsTab({ f }: { f: Filters }) {
  const rows = useDB(d => filterPayments(d, f), [f.key])
  const names = useDB(d => Object.fromEntries(d.contacts.map(c => [c.id, c])))
  const exps = useDB(d => Object.fromEntries(d.experiences.map(e => [e.id, e.title])))
  const cols: Column<Payment>[] = [
    { key: 'at', header: 'Date', render: p => <span className="tnum">{fmtDate(dateInTz(p.at))}</span>, sort: p => p.at, width: 90 },
    { key: 'ref', header: 'Reference', render: p => <span className="mono xs">{p.reference}</span>, sort: p => p.reference },
    { key: 'c', header: 'Customer', render: p => <span onClick={e => e.stopPropagation()}><ContactLink id={p.contactId} noAvatar /></span>, sort: p => fullName(names[p.contactId]) },
    { key: 'desc', header: 'Description', render: p => <span className="ellipsis" style={{ display: 'block', maxWidth: 220 }} title={p.description}>{p.description}</span> },
    { key: 'div', header: 'Division', render: p => <DivTag id={p.division} short />, sort: p => p.division },
    { key: 'exp', header: 'Experience', render: p => p.experienceId ? <span className="ellipsis small" style={{ display: 'block', maxWidth: 170 }} title={exps[p.experienceId]}>{exps[p.experienceId]}</span> : <span className="faint">—</span>, sort: p => exps[p.experienceId ?? ''] ?? '' },
    { key: 'm', header: 'Method', render: p => <span className="small muted">{METHOD_LABEL[p.method]}</span>, sort: p => p.method },
    { key: 'k', header: 'Product', render: p => <span className="small">{KIND_LABEL[p.kind]}</span>, sort: p => p.kind },
    { key: 'amt', header: 'Amount', num: true, render: p => <span className="strong">{fmtMoney(p.amount)}</span>, sort: p => p.amount.currency + String(p.amount.amount).padStart(12, '0') },
    { key: 's', header: 'Status', render: p => <span className="row gap4"><Status value={p.status} /><Simulated /></span>, sort: p => p.status },
  ]
  const exportIt = () => exportCsv('sahra-transactions', [['Date', 'Reference', 'Customer', 'Email', 'Description', 'Division', 'Experience', 'Method', 'Product', 'Currency', 'Amount', 'Status', 'Simulated'],
    ...rows.map(p => [dateInTz(p.at), p.reference, fullName(names[p.contactId]), names[p.contactId]?.email ?? '', p.description, p.division, exps[p.experienceId ?? ''] ?? '', METHOD_LABEL[p.method], KIND_LABEL[p.kind], p.amount.currency, plain(p.amount), p.status, 'yes'])])
  return <DataTable rows={rows} columns={cols} rowKey={p => p.id} onRowClick={p => setQuery({ pay: p.id })} initialSort={{ key: 'at', dir: -1 }} dense
    toolbar={<div className="row wrap" style={{ padding: '8px 12px', borderBottom: '1px solid var(--line)' }}><span className="small muted">{rows.length} simulated payments · gross <PerCurrency list={rows.map(p => p.amount)} /></span><Btn size="sm" icon="download" perm="finance.export" className="end" onClick={exportIt}>Export CSV</Btn></div>}
    footerNote={<>Amounts in original currency. All payments are simulated; production status comes from verified Stripe webhooks.</>}
    mobileCard={p => <><div className="row between"><span className="strong ellipsis">{fullName(names[p.contactId])}</span><span className="tnum strong">{fmtMoney(p.amount)}</span></div><div className="small muted ellipsis">{p.description}</div><div className="kv"><span>{fmtDate(dateInTz(p.at))}</span><span>{KIND_LABEL[p.kind]}</span><Status value={p.status} /><Simulated /></div></>} />
}

// ------------------------------------------------------------ invoices
interface InvRow { inv: Invoice; status: Invoice['status']; total: number; paid: number; balance: number; name: string; exp?: string }
export function InvoicesTab({ f }: { f: Filters }) {
  const rows = useDB(d => d.invoices.map(inv => ({ inv, status: finance.invoiceStatus(inv, d), total: finance.invoiceTotals(inv).total, paid: finance.invoicePaid(inv, d), balance: finance.invoiceBalance(inv, d), name: fullName(d.contacts.find(c => c.id === inv.contactId)), exp: d.experiences.find(e => e.id === inv.experienceId)?.title }))
    .filter(r => inPeriod(r.inv.issueDate, f.period) && (f.div === 'all' || r.inv.division === f.div) && (!f.exp || r.inv.experienceId === f.exp) && (!f.contact || r.inv.contactId === f.contact) && (!f.status || r.status === f.status)), [f.key])
  const m = (r: InvRow, a: number) => fmtMoney({ amount: a, currency: r.inv.currency })
  const cols: Column<InvRow>[] = [
    { key: 'n', header: 'Number', render: r => <span className="strong tnum">{r.inv.number}</span>, sort: r => r.inv.number },
    { key: 'c', header: 'Customer', render: r => r.name, sort: r => r.name },
    { key: 'd', header: 'Division', render: r => <DivTag id={r.inv.division} short />, sort: r => r.inv.division },
    { key: 'e', header: 'Experience', render: r => r.exp ? <span className="ellipsis small" style={{ display: 'block', maxWidth: 180 }} title={r.exp}>{r.exp}</span> : <span className="faint">—</span>, sort: r => r.exp ?? '' },
    { key: 'i', header: 'Issued', render: r => <span className="tnum">{fmtDate(r.inv.issueDate)}</span>, sort: r => r.inv.issueDate },
    { key: 'due', header: 'Due', render: r => <span className="tnum" style={{ color: r.status === 'overdue' ? 'var(--bad)' : undefined }}>{fmtDate(r.inv.dueDate)}</span>, sort: r => r.inv.dueDate },
    { key: 't', header: 'Total', num: true, render: r => m(r, r.total), sort: r => r.inv.currency + String(r.total).padStart(12, '0') },
    { key: 'p', header: 'Paid', num: true, render: r => <span className="muted">{m(r, r.paid)}</span>, sort: r => r.paid },
    { key: 'b', header: 'Balance', num: true, render: r => <span className="strong">{r.status === 'void' ? '—' : m(r, Math.max(0, r.balance))}</span>, sort: r => r.balance },
    { key: 's', header: 'Status', render: r => <Status value={r.status} />, sort: r => r.status },
  ]
  const exportIt = () => exportCsv('sahra-invoices', [['Number', 'Customer', 'Division', 'Experience', 'Issued', 'Due', 'Currency', 'Total', 'Paid (simulated)', 'Balance', 'Status'],
    ...rows.map(r => [r.inv.number, r.name, r.inv.division, r.exp ?? '', r.inv.issueDate, r.inv.dueDate, r.inv.currency, plain({ amount: r.total, currency: r.inv.currency }), plain({ amount: r.paid, currency: r.inv.currency }), plain({ amount: Math.max(0, r.balance), currency: r.inv.currency }), r.status])])
  const open = rows.filter(r => r.status !== 'void' && r.status !== 'draft')
  return <DataTable rows={rows} columns={cols} rowKey={r => r.inv.id} onRowClick={r => setQuery({ invoice: r.inv.id })} initialSort={{ key: 'n', dir: -1 }}
    toolbar={<div className="row wrap" style={{ padding: '8px 12px', borderBottom: '1px solid var(--line)' }}><span className="small muted">{rows.length} invoices · balance due <PerCurrency list={open.map(r => ({ amount: Math.max(0, r.balance), currency: r.inv.currency }))} empty="none" /></span><span className="end row gap4"><Btn size="sm" icon="download" perm="finance.export" onClick={exportIt}>Export CSV</Btn><Btn size="sm" variant="primary" icon="plus" perm="finance.write" to="/finance/invoices/new">New invoice</Btn></span></div>}
    footerNote="Totals in each invoice's own currency. Paid amounts are simulated."
    mobileCard={r => <><div className="row between"><span className="strong">{r.inv.number} · {r.name}</span><Status value={r.status} /></div><div className="small muted ellipsis">{r.exp ?? 'No experience'}</div><div className="kv"><span>Due {fmtDate(r.inv.dueDate)}</span><span className="tnum">Total {m(r, r.total)}</span><span className="tnum strong">Balance {m(r, Math.max(0, r.balance))}</span></div></>} />
}

// ------------------------------------------------------------ outstanding
export function OutstandingTab({ f }: { f: Filters }) {
  const groups = useDB(d => {
    const list = finance.outstanding(d).filter(o => (f.div === 'all' || o.invoice.division === f.div) && (!f.exp || o.invoice.experienceId === f.exp) && (!f.contact || o.contactId === f.contact))
    const map = new Map<string, typeof list>()
    for (const o of list) map.set(o.contactId, [...(map.get(o.contactId) ?? []), o])
    return [...map.entries()].map(([contactId, items]) => ({ contactId, items, name: fullName(d.contacts.find(c => c.id === contactId)), nextDue: items.map(i => i.nextDue ?? '').sort()[0], overdue: items.some(i => i.status === 'overdue') }))
      .sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.nextDue.localeCompare(b.nextDue))
  }, [f.key])
  const exps = useDB(d => Object.fromEntries(d.experiences.map(e => [e.id, e.title])))
  const [reminder, setReminder] = useState<string>()
  const [pay, setPay] = useState<string>()
  const all = groups.flatMap(g => g.items)
  const exportIt = () => exportCsv('sahra-outstanding', [['Customer', 'Invoice', 'Experience', 'Currency', 'Balance', 'Next due', 'Days overdue', 'Status'], ...all.map(o => [groups.find(g => g.contactId === o.contactId)!.name, o.invoice.number, exps[o.invoice.experienceId ?? ''] ?? '', o.invoice.currency, plain({ amount: o.balance, currency: o.invoice.currency }), o.nextDue ?? '', o.status === 'overdue' && o.nextDue ? diffDays(today(), o.nextDue) : 0, o.status])])
  if (!groups.length) return <Panel><Empty icon="checkCircle" title="No outstanding balances" body="Every issued invoice in this view is paid in full (simulated)." /></Panel>
  return <div className="col gap12">
    <div className="row wrap"><span className="small muted">{groups.length} customers · {all.length} invoices · <PerCurrency list={all.map(o => ({ amount: o.balance, currency: o.invoice.currency }))} /> · <span style={{ color: 'var(--bad)' }}>{all.filter(o => o.status === 'overdue').length} overdue</span></span><Btn size="sm" icon="download" perm="finance.export" className="end" onClick={exportIt}>Export CSV</Btn></div>
    {groups.map(g => <section key={g.contactId} className="panel">
      <div className="panel-h"><div className="grow" style={{ minWidth: 0 }}><ContactLink id={g.contactId} sub={`${g.items.length} open invoice${g.items.length > 1 ? 's' : ''} · next due ${g.nextDue ? relDay(g.nextDue) : '—'}`} /></div><PerCurrency list={g.items.map(o => ({ amount: o.balance, currency: o.invoice.currency }))} className="strong" /></div>
      <div className="divide">{g.items.map(o => {
        const od = o.status === 'overdue' && o.nextDue ? diffDays(today(), o.nextDue) : 0
        return <div key={o.invoice.id} className="list-row wrap" style={{ alignItems: 'center' }}>
          <div className="grow" style={{ minWidth: 180 }}>
            <button type="button" className="btn ghost xs" style={{ padding: 0, height: 'auto' }} onClick={() => setQuery({ invoice: o.invoice.id })}><span className="strong">{o.invoice.number}</span></button>
            <span className="small muted"> · {o.invoice.experienceId ? exps[o.invoice.experienceId] : 'No experience'}</span>
            <div className="xs faint">Next due {o.nextDue ? fmtDate(o.nextDue, { year: true }) : '—'}{od > 0 && <span style={{ color: 'var(--bad)' }}> · {od} day{od > 1 ? 's' : ''} overdue</span>}</div>
          </div>
          <Status value={o.status} />
          <span className="tnum strong" style={{ minWidth: 90, textAlign: 'right' }}>{fmtMoney({ amount: o.balance, currency: o.invoice.currency })}</span>
          <span className="row gap4"><Btn size="sm" icon="mail" onClick={() => setReminder(o.invoice.id)}>Prepare reminder</Btn><Btn size="sm" icon="wallet" perm="finance.write" onClick={() => setPay(o.invoice.id)}>Record simulated payment</Btn></span>
        </div>
      })}</div>
    </section>)}
    <ReminderModal invoiceId={reminder} onClose={() => setReminder(undefined)} />
    <RecordPaymentModal invoiceId={pay} open={!!pay} onClose={() => setPay(undefined)} />
  </div>
}

function ReminderModal({ invoiceId, onClose }: { invoiceId?: string; onClose: () => void }) {
  const data = useDB(d => {
    const inv = d.invoices.find(i => i.id === invoiceId)
    if (!inv) return null
    const next = finance.scheduleState(inv, d).find(s => !s.paid)
    const due = next ? next.amount - next.covered : finance.invoiceBalance(inv, d)
    return { inv, contact: d.contacts.find(c => c.id === inv.contactId), exp: d.experiences.find(e => e.id === inv.experienceId), tpl: d.emailTemplates.find(t => t.key === 'payment_reminder'), due, dueDate: next?.due ?? inv.dueDate, consentNote: 'transactional' }
  }, [invoiceId])
  return <Modal open={!!data} onClose={onClose} size="wide" title="Payment reminder" sub={data ? `${data.inv.number} · preview only, not sent` : undefined}
    footer={<><span className="small faint grow">Sending needs the approved email integration. This preview is not sent or logged.</span><Btn onClick={onClose}>Close</Btn></>}>
    {data && (data.tpl ? <div className="col gap12">
      <Callout tone="info">Transactional message about an existing balance. Personalised for {data.contact ? fullName(data.contact) : 'the customer'}. The invoice link stays inactive until Stripe is connected.</Callout>
      <EmailPreview subject={data.tpl.subject} preview={data.tpl.preview} blocks={data.tpl.blocks} contact={data.contact} experience={data.exp} category="transactional"
        extra={{ amount_due: fmtMoney({ amount: data.due, currency: data.inv.currency }), due_date: fmtDate(data.dueDate, { year: true }), invoice_url: '(available once Stripe is connected)', experience_title: data.exp?.title ?? `invoice ${data.inv.number}` }} />
    </div> : <Empty title="Payment reminder template missing" body="Add a template with the key payment_reminder in Marketing." icon="mail" />)}
  </Modal>
}

// ------------------------------------------------------------ refunds
export function RefundsTab({ f }: { f: Filters }) {
  const rows = useDB(d => d.refunds.map(r => ({ r, p: d.payments.find(p => p.id === r.paymentId) })).filter(x => x.p && inPeriod(dateInTz(x.r.at), f.period) && (f.div === 'all' || x.p.division === f.div) && (!f.exp || x.p.experienceId === f.exp) && (!f.contact || x.p.contactId === f.contact)).map(x => ({ ...x, p: x.p!, by: core.userName(x.r.by, d), name: fullName(d.contacts.find(c => c.id === x.p!.contactId)) })), [f.key])
  type R = (typeof rows)[number]
  const cols: Column<R>[] = [
    { key: 'at', header: 'Date', render: x => <span className="tnum">{fmtDate(dateInTz(x.r.at))}</span>, sort: x => x.r.at, width: 90 },
    { key: 'pay', header: 'Payment', render: x => <span className="mono xs">{x.p.reference}</span>, sort: x => x.p.reference },
    { key: 'c', header: 'Customer', render: x => x.name, sort: x => x.name },
    { key: 'd', header: 'Paid for', render: x => <span className="small ellipsis" style={{ display: 'block', maxWidth: 220 }}>{x.p.description}</span> },
    { key: 'div', header: 'Division', render: x => <DivTag id={x.p.division} short /> },
    { key: 'reason', header: 'Reason', render: x => x.r.reason },
    { key: 'by', header: 'By', render: x => <span className="small muted">{x.by}</span> },
    { key: 'amt', header: 'Amount', num: true, render: x => <span className="strong">−{fmtMoney(x.r.amount)}</span>, sort: x => x.r.amount.amount },
    { key: 's', header: '', render: () => <Simulated /> },
  ]
  const exportIt = () => exportCsv('sahra-refunds', [['Date', 'Payment', 'Customer', 'Paid for', 'Division', 'Reason', 'By', 'Currency', 'Amount', 'Simulated'], ...rows.map(x => [dateInTz(x.r.at), x.p.reference, x.name, x.p.description, x.p.division, x.r.reason, x.by, x.r.amount.currency, plain(x.r.amount), 'yes'])])
  return <DataTable rows={rows} columns={cols} rowKey={x => x.r.id} onRowClick={x => setQuery({ pay: x.p.id })} initialSort={{ key: 'at', dir: -1 }}
    empty={<Empty icon="undo" title="No refunds in this view" body="Simulated refunds are recorded from a payment's detail drawer." />}
    toolbar={<div className="row wrap" style={{ padding: '8px 12px', borderBottom: '1px solid var(--line)' }}><span className="small muted">{rows.length} simulated refunds · <PerCurrency list={rows.map(x => x.r.amount)} empty="none" /></span><Btn size="sm" icon="download" perm="finance.export" className="end" onClick={exportIt}>Export CSV</Btn></div>}
    footerNote="Refunds are simulated and recorded in the original payment currency."
    mobileCard={x => <><div className="row between"><span className="strong">{x.name}</span><span className="tnum strong">−{fmtMoney(x.r.amount)}</span></div><div className="small muted">{x.r.reason}</div><div className="kv"><span>{fmtDate(dateInTz(x.r.at))}</span><span className="mono">{x.p.reference}</span><Simulated /></div></>} />
}
