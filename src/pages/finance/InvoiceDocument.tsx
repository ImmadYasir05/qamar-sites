// Printable, PDF-ready invoice layout. Shared by the invoice drawer and the live preview in the builder.
import type { Currency, DivisionId, InstalmentPlanItem, InvoiceLine, InvoiceStatus, Payment, Refund } from '@/data/types'
import { useDB } from '@/data/db'
import { fmtMoney, fmtDate, fmtRange, fullName, dateInTz, today } from '@/lib/format'
import { finance } from '@/services'
import { Verified } from '@/ui/kit'
import { METHOD_LABEL } from './shared'

export interface DocInvoice {
  number?: string; contactId?: string; division: DivisionId; experienceId?: string; currency: Currency
  lines: InvoiceLine[]; issueDate: string; dueDate: string; schedule: InstalmentPlanItem[]; notes: string; status: InvoiceStatus
}
export type ScheduleRow = InstalmentPlanItem & { covered: number; paid: boolean; overdue: boolean }

const STATUS_TEXT: Record<InvoiceStatus, string> = { draft: 'Draft', open: 'Open', 'partially-paid': 'Part paid', paid: 'Paid', void: 'Void', overdue: 'Overdue' }
const STATUS_COLOR: Record<InvoiceStatus, string> = { draft: '#7A7064', open: '#3E5D6C', 'partially-paid': '#A8741C', paid: '#3D7650', void: '#7A7064', overdue: '#AE3F3B' }

export function InvoiceDocument({ inv, schedule, payments = [], refunds = [], preview }: { inv: DocInvoice; schedule?: ScheduleRow[]; payments?: Payment[]; refunds?: Refund[]; preview?: boolean }) {
  const contact = useDB(d => d.contacts.find(c => c.id === inv.contactId), [inv.contactId])
  const exp = useDB(d => d.experiences.find(e => e.id === inv.experienceId), [inv.experienceId])
  const division = useDB(d => d.divisions.find(x => x.id === inv.division), [inv.division])
  const legal = useDB(d => d.settings.legalName)
  const t = finance.invoiceTotals(inv)
  const m = (amount: number) => fmtMoney({ amount, currency: inv.currency })
  // Same rule as finance.invoicePaid: succeeded or part-refunded payments in the invoice currency, less their refunds.
  const counted = payments.filter(p => p.amount.currency === inv.currency && (p.status === 'succeeded' || p.status === 'partially-refunded'))
  const paid = counted.reduce((a, p) => a + p.amount.amount, 0) - refunds.filter(r => counted.some(p => p.id === r.paymentId)).reduce((a, r) => a + r.amount.amount, 0)
  const balance = t.total - paid
  const rows: ScheduleRow[] = schedule ?? inv.schedule.map(s => ({ ...s, covered: 0, paid: false, overdue: false }))
  const timeline = [
    ...payments.map(p => ({ at: p.at, kind: 'pay' as const, p })),
    ...refunds.map(r => ({ at: r.at, kind: 'refund' as const, r })),
  ].sort((a, b) => a.at.localeCompare(b.at))

  return <article className="print-sheet fin-doc" aria-label={`Invoice ${inv.number ?? 'draft'}`}>
    <style>{DOC_CSS}</style>
    <header className="fd-head">
      <div>
        <div className="fd-mark">SAHRA &amp; SOUL</div>
        <div className="fd-rule" />
        <div className="fd-small">{legal}<br />Northern Virginia / DMV<br />billing@demo.sahraandsoul.example</div>
      </div>
      <div className="fd-meta">
        <div className="fd-eyebrow">Invoice</div>
        <div className="fd-num">{inv.number ?? 'Number on save'}</div>
        <span className="fd-status" style={{ color: STATUS_COLOR[inv.status], borderColor: STATUS_COLOR[inv.status] }}>{STATUS_TEXT[inv.status]}</span>
        <dl className="fd-dl">
          <dt>Issued</dt><dd>{fmtDate(inv.issueDate, { year: true })}</dd>
          <dt>Due</dt><dd>{fmtDate(inv.dueDate, { year: true })}</dd>
          <dt>Currency</dt><dd>{inv.currency}</dd>
        </dl>
      </div>
    </header>

    <section className="fd-parties">
      <div>
        <div className="fd-eyebrow">Billed to</div>
        {contact ? <><div className="fd-strong">{fullName(contact)}</div><div className="fd-small">{contact.email}<br />{[contact.city, contact.region].filter(Boolean).join(', ')}</div></> : <div className="fd-small fd-faint">Choose a customer</div>}
      </div>
      <div>
        <div className="fd-eyebrow">For</div>
        {exp ? <><div className="fd-strong">{exp.title}</div><div className="fd-small">{fmtRange(exp.startDate, exp.endDate)} · {exp.destination} <span className="no-print"><Verified v={exp.verification} compact /></span></div></> : <div className="fd-strong">{division?.name ?? 'Sahra & Soul'}</div>}
        {exp && <div className="fd-small fd-faint">{division?.name}</div>}
      </div>
    </section>

    <table className="fd-lines">
      <thead><tr><th>Description</th><th className="n">Qty</th><th className="n">Unit price</th><th className="n opt">Discount</th><th className="n opt">Tax</th><th className="n">Amount</th></tr></thead>
      <tbody>
        {inv.lines.map(l => <tr key={l.id}>
          <td>{l.description || <span className="fd-faint">Line item</span>}</td>
          <td className="n">{l.quantity}</td>
          <td className="n">{m(l.unit)}</td>
          <td className="n opt">{l.discountPct ? `${l.discountPct}%` : '—'}</td>
          <td className="n opt">{l.taxRate ? `${l.taxRate}%` : '—'}</td>
          <td className="n">{m(finance.lineTotal(l))}</td>
        </tr>)}
        {!inv.lines.length && <tr><td colSpan={6} className="fd-faint">No line items yet</td></tr>}
      </tbody>
    </table>

    <div className="fd-totals">
      <dl>
        <dt>Subtotal</dt><dd>{m(t.subtotal)}</dd>
        {t.discount !== 0 && <><dt>Discount</dt><dd>−{m(t.discount)}</dd></>}
        <dt>Tax</dt><dd>{m(t.tax)}</dd>
        <dt className="fd-total">Total</dt><dd className="fd-total">{m(t.total)}</dd>
        {!preview && <><dt>Paid (simulated)</dt><dd>{paid ? `−${m(paid)}` : m(0)}</dd><dt className="fd-strong">Balance due</dt><dd className="fd-strong">{m(Math.max(0, balance))}</dd></>}
      </dl>
    </div>

    {rows.length > 0 && <section className="fd-block">
      <div className="fd-eyebrow">Payment schedule</div>
      <table className="fd-lines fd-compact">
        <thead><tr><th>Instalment</th><th>Due</th><th className="n">Amount</th><th className="n">State</th></tr></thead>
        <tbody>{rows.map(s => <tr key={s.id}>
          <td>{s.label || 'Instalment'}</td>
          <td>{s.due ? fmtDate(s.due, { year: true }) : '—'}</td>
          <td className="n">{m(s.amount)}</td>
          <td className="n">{s.paid ? <span style={{ color: '#3D7650' }}>Paid</span> : s.overdue ? <span style={{ color: '#AE3F3B' }}>Overdue{s.covered > 0 ? ` · ${m(s.amount - s.covered)} left` : ''}</span> : s.covered > 0 ? <span style={{ color: '#A8741C' }}>{m(s.amount - s.covered)} left</span> : <span className="fd-faint">{preview ? 'Scheduled' : s.due && s.due >= today() ? 'Upcoming' : 'Unpaid'}</span>}</td>
        </tr>)}</tbody>
      </table>
    </section>}

    {!preview && <section className="fd-block">
      <div className="fd-eyebrow">Payment history</div>
      {timeline.length ? <ul className="fd-tl">{timeline.map(x => x.kind === 'pay'
        ? <li key={x.p.id}><span>{fmtDate(dateInTz(x.p.at), { year: true })}</span><span>{x.p.description} · {METHOD_LABEL[x.p.method]} · <span className="fd-faint">{x.p.reference}</span> <em className="fd-sim">Simulated</em>{x.p.status === 'failed' || x.p.status === 'pending' ? ` · ${x.p.status}` : ''}</span><span className="n">{fmtMoney(x.p.amount)}</span></li>
        : <li key={x.r.id}><span>{fmtDate(dateInTz(x.r.at), { year: true })}</span><span>Refund · {x.r.reason} <em className="fd-sim">Simulated</em></span><span className="n">−{fmtMoney(x.r.amount)}</span></li>)}</ul>
        : <div className="fd-small fd-faint">No payments recorded.</div>}
    </section>}

    <section className="fd-block fd-notes">
      {inv.notes.trim() && <p>{inv.notes}</p>}
      {!/demonstration invoice/i.test(inv.notes) && <p className="fd-faint">Demonstration invoice. Not a request for payment.</p>}
    </section>
    <footer className="fd-foot">In production, payment status comes only from verified Stripe webhooks. Amounts shown in {inv.currency}.</footer>
  </article>
}

const DOC_CSS = `
.fin-doc { background: #FFFDF9; color: #1F1A15; border: 1px solid var(--line); border-radius: 10px; padding: 34px 36px 26px; font-size: 12.5px; line-height: 1.5; font-variant-numeric: tabular-nums; box-shadow: var(--shadow-1) }
.fin-doc .fd-head { display: flex; justify-content: space-between; gap: 20px; align-items: flex-start }
.fin-doc .fd-mark { font-family: var(--brand-font); letter-spacing: .24em; font-size: 17px; color: #1A1714 }
.fin-doc .fd-rule { width: 54px; height: 1px; background: #B8935F; margin: 8px 0 10px }
.fin-doc .fd-small { font-size: 11.5px; color: #5C5348 }
.fin-doc .fd-faint { color: #9A8F80 }
.fin-doc .fd-strong { font-weight: 600; color: #1A1714 }
.fin-doc .fd-eyebrow { font-size: 10px; letter-spacing: .14em; text-transform: uppercase; color: #8B8173; margin-bottom: 4px; font-weight: 600 }
.fin-doc .fd-meta { text-align: right }
.fin-doc .fd-num { font-size: 18px; font-weight: 600; letter-spacing: -.01em; color: #1A1714 }
.fin-doc .fd-status { display: inline-block; margin-top: 4px; padding: 1px 8px; border: 1px solid; border-radius: 4px; font-size: 10.5px; letter-spacing: .06em; text-transform: uppercase; font-weight: 600 }
.fin-doc .fd-dl { display: grid; grid-template-columns: auto auto; gap: 1px 12px; margin: 10px 0 0; justify-content: end; font-size: 11.5px }
.fin-doc .fd-dl dt { color: #8B8173 } .fin-doc .fd-dl dd { margin: 0; text-align: right }
.fin-doc .fd-parties { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 26px 0 20px; padding-top: 16px; border-top: 1px solid #E8DFD1 }
.fin-doc .fd-lines { width: 100%; border-collapse: collapse }
.fin-doc .fd-lines th { text-align: left; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: #8B8173; font-weight: 600; padding: 7px 6px; border-bottom: 1px solid #1F1A15 }
.fin-doc .fd-lines td { padding: 9px 6px; border-bottom: 1px solid #EDE5D8; vertical-align: top }
.fin-doc .fd-lines .n { text-align: right; white-space: nowrap }
.fin-doc .fd-compact td { padding: 6px }
.fin-doc .fd-totals { display: flex; justify-content: flex-end; margin-top: 12px }
.fin-doc .fd-totals dl { display: grid; grid-template-columns: auto auto; gap: 4px 28px; margin: 0; min-width: 240px }
.fin-doc .fd-totals dt { color: #5C5348 } .fin-doc .fd-totals dd { margin: 0; text-align: right; white-space: nowrap }
.fin-doc .fd-total { font-size: 14px; font-weight: 600; color: #1A1714 !important; border-top: 1px solid #1F1A15; padding-top: 6px; margin-top: 2px }
.fin-doc .fd-block { margin-top: 22px }
.fin-doc .fd-tl { list-style: none; margin: 0; padding: 0 }
.fin-doc .fd-tl li { display: grid; grid-template-columns: 96px minmax(0, 1fr) auto; gap: 10px; padding: 6px 0; border-bottom: 1px solid #EDE5D8 }
.fin-doc .fd-tl li:last-child { border-bottom: 0 }
.fin-doc .fd-tl .n { text-align: right; white-space: nowrap }
.fin-doc .fd-sim { font-style: normal; font-size: 10px; letter-spacing: .04em; color: #8A6A35; background: #F3EADB; padding: 0 5px; border-radius: 3px }
.fin-doc .fd-notes p { margin: 0 0 4px; color: #3B342C; white-space: pre-wrap }
.fin-doc .fd-foot { margin-top: 22px; padding-top: 10px; border-top: 1px solid #E8DFD1; font-size: 10.5px; color: #9A8F80; text-align: center }
@media (max-width: 560px) {
  .fin-doc { padding: 20px 16px 18px }
  .fin-doc .fd-head { flex-direction: column } .fin-doc .fd-meta { text-align: left } .fin-doc .fd-dl { justify-content: start } .fin-doc .fd-dl dd { text-align: left }
  .fin-doc .fd-parties { grid-template-columns: 1fr; gap: 12px }
  .fin-doc .fd-lines .opt { display: none }
  .fin-doc .fd-tl li { grid-template-columns: minmax(0, 1fr) auto } .fin-doc .fd-tl li > span:first-child { grid-column: 1 / -1; color: #8B8173; font-size: 11px }
  .fin-doc .fd-totals dl { min-width: 0; width: 100% }
}
@media print {
  @page { margin: 14mm }
  body.fin-print > * { display: none !important }
  body.fin-print > .drawer { display: block !important; position: static !important; width: auto !important; height: auto !important; border: 0 !important; box-shadow: none !important; animation: none !important; background: #fff !important }
  body.fin-print > .drawer .drawer-h, body.fin-print > .drawer .drawer-f { display: none !important }
  body.fin-print > .drawer .drawer-b { overflow: visible !important; padding: 0 !important }
  .fin-doc { border: 0 !important; box-shadow: none !important; padding: 0 !important; background: #fff !important; font-size: 11.5px }
  .fin-doc .fd-lines .opt { display: table-cell !important }
  .fin-doc .fd-lines tr, .fin-doc .fd-tl li { break-inside: avoid }
}
`

/** Prints only the open invoice drawer's document (the page print CSS already hides the app chrome). */
export function printInvoice() {
  document.body.classList.add('fin-print')
  const done = () => { document.body.classList.remove('fin-print'); window.removeEventListener('afterprint', done) }
  window.addEventListener('afterprint', done)
  window.print()
  setTimeout(done, 1500)
}
