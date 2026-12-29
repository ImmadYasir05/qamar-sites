// Operational financial reporting. Every payment and refund here is simulated and labelled as such.
// Production: payment status comes only from verified Stripe webhooks on the server; the browser can never mark a live payment as paid.
import type { DB, Invoice, InvoiceLine, Payment, Money, Currency, DivisionId, Expense, ExpenseCategory } from '@/data/types'
import { getDB, mutate } from '@/data/db'
import { uid } from '@/lib/ids'
import { audit, activity, require, notify } from './core'
import { today, byCurrency, convert, sumConverted, dateInTz, fmtMoney, addDays } from '@/lib/format'

export const lineTotal = (l: InvoiceLine) => Math.round(l.quantity * l.unit * (1 - l.discountPct / 100))
export const lineTax = (l: InvoiceLine) => Math.round(lineTotal(l) * l.taxRate / 100)
export function invoiceTotals(inv: Pick<Invoice, 'lines' | 'currency'>) {
  const subtotal = inv.lines.reduce((a, l) => a + Math.round(l.quantity * l.unit), 0)
  const discount = inv.lines.reduce((a, l) => a + Math.round(l.quantity * l.unit) - lineTotal(l), 0)
  const tax = inv.lines.reduce((a, l) => a + lineTax(l), 0)
  return { subtotal, discount, tax, total: subtotal - discount + tax, currency: inv.currency }
}
const counts = (p: Payment) => p.status === 'succeeded' || p.status === 'partially-refunded'
export function invoicePaid(inv: Invoice, d: DB = getDB()) {
  const pays = d.payments.filter(p => p.invoiceId === inv.id && counts(p) && p.amount.currency === inv.currency)
  const refunded = d.refunds.filter(r => pays.some(p => p.id === r.paymentId)).reduce((a, r) => a + r.amount.amount, 0)
  return pays.reduce((a, p) => a + p.amount.amount, 0) - refunded
}
export function invoiceBalance(inv: Invoice, d: DB = getDB()) { return invoiceTotals(inv).total - invoicePaid(inv, d) }
export function invoiceStatus(inv: Invoice, d: DB = getDB()): Invoice['status'] {
  if (inv.status === 'void' || inv.status === 'draft') return inv.status
  const bal = invoiceBalance(inv, d), paid = invoicePaid(inv, d)
  if (bal <= 0) return 'paid'
  const nextDue = inv.schedule.length ? scheduleState(inv, d).find(s => !s.paid)?.due ?? inv.dueDate : inv.dueDate
  if (nextDue < today()) return 'overdue'
  return paid > 0 ? 'partially-paid' : 'open'
}
/** Allocates payments to the instalment schedule in order. */
export function scheduleState(inv: Invoice, d: DB = getDB()) {
  let pool = invoicePaid(inv, d)
  return inv.schedule.map(s => { const covered = Math.min(pool, s.amount); pool -= covered; return { ...s, covered, paid: covered >= s.amount, overdue: covered < s.amount && s.due < today() } })
}

export type InvoiceDraft = Omit<Invoice, 'id' | 'number' | 'createdAt' | 'createdBy'>
export function createInvoice(draft: InvoiceDraft): Invoice {
  require('finance.write')
  let inv!: Invoice
  mutate(d => {
    const n = Math.max(300, ...d.invoices.map(i => Number(i.number.split('-')[1]) || 0)) + 1
    inv = { ...draft, id: uid('inv'), number: `SS-${n}`, createdAt: new Date().toISOString(), createdBy: d.settings.currentUserId }
    d.invoices.unshift(inv)
    audit(d, 'invoice.create', { type: 'invoice', id: inv.id, label: inv.number }, `${fmtMoney({ amount: invoiceTotals(inv).total, currency: inv.currency })} · ${inv.status}`)
    activity(d, { contactId: inv.contactId, division: inv.division, type: 'invoice', label: `Invoice ${inv.number} ${inv.status === 'draft' ? 'drafted' : 'issued'} (demo)` })
  })
  return inv
}
export function updateInvoice(id: string, patch: Partial<Invoice>) { require('finance.write'); mutate(d => { Object.assign(d.invoices.find(i => i.id === id)!, patch); audit(d, 'invoice.update', { type: 'invoice', id, label: d.invoices.find(i => i.id === id)!.number }, Object.keys(patch).join(', ')) }) }
/** Explicit demo control: records a SIMULATED payment. Labelled everywhere; never a real transaction. */
export function recordSimulatedPayment(p: { contactId: string; invoiceId?: string; division: DivisionId; experienceId?: string; amount: Money; method: Payment['method']; kind: Payment['kind']; description: string }) {
  require('finance.write')
  let pay!: Payment
  if (p.amount.amount <= 0) throw new Error('Enter an amount above zero.')
  if (p.invoiceId) { const inv = getDB().invoices.find(i => i.id === p.invoiceId); if (inv) { if (inv.currency !== p.amount.currency) throw new Error(`This invoice is in ${inv.currency}.`); const bal = invoiceBalance(inv); if (p.amount.amount > bal) throw new Error(`That is more than the ${fmtMoney({ amount: bal, currency: inv.currency })} balance.`) } }
  mutate(d => {
    pay = { ...p, id: uid('pay'), reference: `DEMO-PAY-${Math.floor(Math.random() * 90000 + 10000)}`, status: 'succeeded', at: new Date().toISOString(), simulated: true, recordedBy: d.settings.currentUserId }
    d.payments.unshift(pay)
    audit(d, 'payment.simulated', { type: 'payment', id: pay.id, label: pay.reference }, `${fmtMoney(pay.amount)} simulated`)
    activity(d, { contactId: p.contactId, division: p.division, type: 'payment', label: `Simulated payment of ${fmtMoney(p.amount)}: ${p.description}` })
    if (p.invoiceId) {
      const inv = d.invoices.find(i => i.id === p.invoiceId)!
      if (inv.status === 'draft') inv.status = 'open'
      const par = d.participants.find(x => x.contactId === p.contactId && x.experienceId === inv.experienceId)
      if (par) {
        const dep = par.checklist.find(i => i.key.startsWith('deposit')); if (dep && !dep.done) { dep.done = true; dep.doneAt = pay.at }
        if (invoiceBalance(inv, d) <= 0) { const bal = par.checklist.find(i => i.key.startsWith('balance')); if (bal) { bal.done = true; bal.doneAt = pay.at } }
        if (par.status === 'pending-payment') par.status = 'confirmed'
      }
    }
  })
  return pay
}
export function simulateRefund(paymentId: string, amount: Money, reason: string) {
  require('finance.write')
  mutate(d => {
    const p = d.payments.find(x => x.id === paymentId)!
    const already = d.refunds.filter(r => r.paymentId === paymentId).reduce((a, r) => a + r.amount.amount, 0)
    if (amount.currency !== p.amount.currency) throw new Error('Refund must be in the original payment currency.')
    if (amount.amount <= 0 || amount.amount + already > p.amount.amount) throw new Error(`Refund can be at most ${fmtMoney({ amount: p.amount.amount - already, currency: p.amount.currency })}.`)
    d.refunds.unshift({ id: uid('rf'), paymentId, amount, reason, at: new Date().toISOString(), by: d.settings.currentUserId, simulated: true })
    p.status = amount.amount + already >= p.amount.amount ? 'refunded' : 'partially-refunded'
    audit(d, 'refund.simulated', { type: 'payment', id: paymentId, label: p.reference }, `${fmtMoney(amount)}: ${reason}`)
    activity(d, { contactId: p.contactId, division: p.division, type: 'refund', label: `Simulated refund of ${fmtMoney(amount)}` })
  })
}
export function saveExpense(e: Omit<Expense, 'id'> & { id?: string }) { require('finance.write'); mutate(d => { if (e.id) Object.assign(d.expenses.find(x => x.id === e.id)!, e); else d.expenses.unshift({ ...e, id: uid('ex') } as Expense); audit(d, 'expense.save', { type: 'expense', id: e.id ?? 'new', label: e.description }, fmtMoney(e.amount)) }) }
export function deleteExpense(id: string) { require('finance.write'); mutate(d => { d.expenses = d.expenses.filter(e => e.id !== id) }) }

// ------------------------------------------------------------------ reporting
export interface Period { from: string; to: string; label: string }
export function netPayment(p: Payment, d: DB = getDB()): Money {
  const refunded = d.refunds.filter(r => r.paymentId === p.id).reduce((a, r) => a + r.amount.amount, 0)
  return { amount: (p.status === 'failed' || p.status === 'pending') ? 0 : p.amount.amount - refunded, currency: p.amount.currency }
}
export function paymentsIn(period: Period, filter: { division?: DivisionId | 'all'; experienceId?: string } = {}, d: DB = getDB()) {
  return d.payments.filter(p => { const day = dateInTz(p.at); return day >= period.from && day <= period.to && (!filter.division || filter.division === 'all' || p.division === filter.division) && (!filter.experienceId || p.experienceId === filter.experienceId) })
}
export function revenue(period: Period, filter: { division?: DivisionId | 'all'; experienceId?: string } = {}, d: DB = getDB()) {
  const list = paymentsIn(period, filter, d).map(p => netPayment(p, d))
  return { byCurrency: byCurrency(list), reporting: sumConverted(list, d.settings.reportingCurrency, d.settings.fxToUSD), count: list.length }
}
export function revenueByDivision(period: Period, d: DB = getDB()) {
  return d.divisions.map(dv => ({ division: dv.id, name: dv.name, ...revenue(period, { division: dv.id }, d) }))
}
export function revenueSeries(from: string, to: string, bucket: 'day' | 'week' | 'month', division: DivisionId | 'all' = 'all', d: DB = getDB()) {
  const keyOf = (day: string) => bucket === 'month' ? day.slice(0, 7) : bucket === 'week' ? weekKey(day) : day
  const map = new Map<string, Record<DivisionId, number>>()
  const keys: string[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) { const k = keyOf(day); if (!map.has(k)) { map.set(k, { soul: 0, strength: 0, strikers: 0, academy: 0 }); keys.push(k) } }
  for (const p of d.payments) {
    const day = dateInTz(p.at); if (day < from || day > to) continue
    if (division !== 'all' && p.division !== division) continue
    const row = map.get(keyOf(day)); if (!row) continue
    row[p.division] += convert(netPayment(p, d), d.settings.reportingCurrency, d.settings.fxToUSD).amount
  }
  return keys.map(k => ({ key: k, ...map.get(k)! }))
}
function weekKey(day: string) { const w = new Date(day + 'T00:00:00Z').getUTCDay(); return addDays(day, -w) }

export interface Outstanding { invoice: Invoice; balance: number; status: Invoice['status']; nextDue?: string; contactId: string }
export function outstanding(d: DB = getDB()): Outstanding[] {
  return d.invoices.filter(i => i.status !== 'void' && i.status !== 'draft').map(i => ({ invoice: i, balance: invoiceBalance(i, d), status: invoiceStatus(i, d), nextDue: scheduleState(i, d).find(s => !s.paid)?.due ?? i.dueDate, contactId: i.contactId })).filter(o => o.balance > 0).sort((a, b) => (a.nextDue ?? '').localeCompare(b.nextDue ?? ''))
}
export function outstandingTotal(d: DB = getDB()) { const o = outstanding(d); return { list: o, byCurrency: byCurrency(o.map(x => ({ amount: x.balance, currency: x.invoice.currency }))), overdue: o.filter(x => x.status === 'overdue') } }

export const CATEGORY_LABEL: Record<ExpenseCategory, string> = { accommodation: 'Accommodation', transportation: 'Transportation', activities: 'Activities', food: 'Food', facilitators: 'Facilitators', marketing: 'Marketing', processing: 'Payment processing', venue: 'Venue', equipment: 'Equipment', other: 'Other' }
export function experienceFinance(experienceId: string, d: DB = getDB()) {
  const fx = d.settings.fxToUSD, rc = d.settings.reportingCurrency
  const pays = d.payments.filter(p => p.experienceId === experienceId).map(p => netPayment(p, d))
  const exps = d.expenses.filter(e => e.experienceId === experienceId)
  const invs = d.invoices.filter(i => i.experienceId === experienceId && i.status !== 'void')
  const billed = byCurrency(invs.map(i => ({ amount: invoiceTotals(i).total, currency: i.currency })))
  const out = byCurrency(invs.map(i => ({ amount: Math.max(0, invoiceBalance(i, d)), currency: i.currency })))
  const cats = Object.keys(CATEGORY_LABEL).map(k => {
    const list = exps.filter(e => e.category === k)
    return { category: k as ExpenseCategory, actual: byCurrency(list.filter(e => e.status === 'actual').map(e => e.amount)), forecast: byCurrency(list.filter(e => e.status === 'forecast').map(e => e.amount)), reportingActual: sumConverted(list.filter(e => e.status === 'actual').map(e => e.amount), rc, fx), reportingForecast: sumConverted(list.filter(e => e.status === 'forecast').map(e => e.amount), rc, fx) }
  }).filter(c => c.actual.length || c.forecast.length)
  const received = sumConverted(pays, rc, fx)
  const costActual = sumConverted(exps.filter(e => e.status === 'actual').map(e => e.amount), rc, fx)
  const costForecast = sumConverted(exps.map(e => e.amount), rc, fx)
  const billedRc = sumConverted(billed, rc, fx)
  return { receivedByCurrency: byCurrency(pays), received, billed, billedRc, outstanding: out, cats, costActual, costForecast, projectedMargin: { amount: billedRc.amount - costForecast.amount, currency: rc }, hasData: exps.length > 0 || pays.length > 0 }
}
/** Forecast with the assumptions spelled out, so nobody mistakes it for a promise. */
export function forecast(days = 90, d: DB = getDB()) {
  const t = today(), end = addDays(t, days)
  const scheduled: Money[] = []
  for (const inv of d.invoices.filter(i => i.status !== 'void' && i.status !== 'draft')) for (const s of scheduleState(inv, d)) if (!s.paid && s.due <= end) scheduled.push({ amount: s.amount - s.covered, currency: inv.currency })
  const last90 = revenue({ from: addDays(t, -90), to: t, label: '' }, {}, d)
  const recurring = d.payments.filter(p => ['pass', 'coaching', 'membership', 'order'].includes(p.kind) && dateInTz(p.at) >= addDays(t, -90)).map(p => netPayment(p, d))
  const recurringMonthly = { amount: Math.round(sumConverted(recurring, d.settings.reportingCurrency, d.settings.fxToUSD).amount / 3), currency: d.settings.reportingCurrency }
  const scheduledRc = sumConverted(scheduled, d.settings.reportingCurrency, d.settings.fxToUSD)
  return { scheduledRc, recurringMonthly, total: { amount: scheduledRc.amount + recurringMonthly.amount * (days / 30), currency: d.settings.reportingCurrency }, last90: last90.reporting, assumptions: [`Instalments already scheduled on open invoices and due in the next ${days} days are paid on time.`, 'Passes, coaching, memberships and Academy orders continue at the average of the last 90 days.', 'No new retreats are added. Refunds and failed payments are not predicted.', 'Other currencies are converted at the fixed demo rates shown in Settings.'] }
}
export const cur = (c: Currency) => c
export function notifyOverdue() { mutate(d => { const o = outstandingTotal(d).overdue; if (o.length) notify(d, { kind: 'payment', title: `${o.length} balances overdue`, body: 'From the daily check (demo).', href: '/finance?tab=outstanding' }) }) }
