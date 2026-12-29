import type { Currency, Money, DateOnly, ISO } from '@/data/types'

// ---- money ---------------------------------------------------------------
const DECIMALS: Record<Currency, number> = { USD: 2, CAD: 2, GBP: 2, BDT: 2, SAR: 2 }
const SYMBOL: Record<Currency, string> = { USD: '$', CAD: 'CA$', GBP: '£', BDT: '৳', SAR: 'SAR ' }

export const money = (amount: number, currency: Currency = 'USD'): Money => ({ amount: Math.round(amount), currency })
export const major = (m: Money) => m.amount / 10 ** DECIMALS[m.currency]
export const toMinor = (n: number, c: Currency = 'USD') => Math.round(n * 10 ** DECIMALS[c])

export function fmtMoney(m: Money | undefined | null, opts: { compact?: boolean; noCents?: boolean; sign?: boolean } = {}): string {
  if (!m) return '—'
  const v = major(m)
  const neg = v < 0
  const abs = Math.abs(v)
  let body: string
  if (opts.compact && abs >= 10000) body = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(abs)
  else body = new Intl.NumberFormat('en-US', { minimumFractionDigits: opts.noCents || Number.isInteger(abs) ? 0 : 2, maximumFractionDigits: opts.noCents ? 0 : 2 }).format(abs)
  const s = SYMBOL[m.currency] + body
  return neg ? `−${s}` : opts.sign && v > 0 ? `+${s}` : s
}

/** Sums only amounts in the same currency. Throws on a mix, so nothing is silently added across currencies. */
export function sumSame(list: Money[], currency: Currency): Money {
  let t = 0
  for (const m of list) { if (m.currency !== currency) throw new Error(`Currency mismatch: ${m.currency} in ${currency} sum`); t += m.amount }
  return { amount: t, currency }
}
/** Groups amounts by their original currency. */
export function byCurrency(list: Money[]): Money[] {
  const map = new Map<Currency, number>()
  for (const m of list) map.set(m.currency, (map.get(m.currency) ?? 0) + m.amount)
  return [...map.entries()].map(([currency, amount]) => ({ currency, amount }))
}
/** Converts into the reporting currency with the explicit demo rate table. */
export function convert(m: Money, to: Currency, fxToUSD: Record<Currency, number>): Money {
  if (m.currency === to) return m
  const usd = major(m) * fxToUSD[m.currency]
  const target = usd / fxToUSD[to]
  return { amount: Math.round(target * 10 ** DECIMALS[to]), currency: to }
}
export function sumConverted(list: Money[], to: Currency, fx: Record<Currency, number>): Money {
  return { amount: list.reduce((a, m) => a + convert(m, to, fx).amount, 0), currency: to }
}
export const fmtMoneyList = (list: Money[]) => list.length ? list.map(m => fmtMoney(m)).join(' + ') : fmtMoney({ amount: 0, currency: 'USD' })

// ---- numbers ---------------------------------------------------------------
export const fmtNum = (n: number) => new Intl.NumberFormat('en-US').format(n)
export const fmtPct = (n: number, d = 0) => `${(n * 100).toFixed(d)}%`
export const plural = (n: number, one: string, many = one + 's') => `${fmtNum(n)} ${n === 1 ? one : many}`

// ---- dates -----------------------------------------------------------------
export const ORG_TZ = 'America/New_York'
const dtfCache = new Map<string, Intl.DateTimeFormat>()
function dtf(tz: string, o: Intl.DateTimeFormatOptions) {
  const k = tz + JSON.stringify(o)
  let f = dtfCache.get(k)
  if (!f) { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, ...o }); dtfCache.set(k, f) }
  return f
}
/** Calendar date (YYYY-MM-DD) of an instant in a time zone. */
export function dateInTz(iso: ISO | Date, tz = ORG_TZ): DateOnly {
  const p = dtf(tz, { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso))
  const g = (t: string) => p.find(x => x.type === t)!.value
  return `${g('year')}-${g('month')}-${g('day')}`
}
export function timeInTz(iso: ISO | Date, tz = ORG_TZ) { return dtf(tz, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) }
export function minutesInTz(iso: ISO | Date, tz = ORG_TZ) {
  const p = dtf(tz, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso))
  return Number(p.find(x => x.type === 'hour')!.value) * 60 + Number(p.find(x => x.type === 'minute')!.value)
}
/** Offset in minutes of a zone at an instant (e.g. -300 for New York in winter). */
export function tzOffset(tz: string, at: Date) {
  const p = dtf(tz, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(at)
  const g = (t: string) => Number(p.find(x => x.type === t)!.value)
  const asUTC = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second'))
  return Math.round((asUTC - at.getTime()) / 60000)
}
/** Wall-clock date + time in a zone → UTC ISO. */
export function zonedToISO(date: DateOnly, time: string, tz = ORG_TZ): ISO {
  const [y, m, d] = date.split('-').map(Number), [hh, mm] = time.split(':').map(Number)
  const guess = new Date(Date.UTC(y, m - 1, d, hh, mm))
  const off = tzOffset(tz, guess)
  const first = new Date(guess.getTime() - off * 60000)
  const off2 = tzOffset(tz, first)
  return new Date(guess.getTime() - off2 * 60000).toISOString()
}
export function parseDate(d: DateOnly) { const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)) }
export function addDays(d: DateOnly, n: number): DateOnly { const x = parseDate(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
export function diffDays(a: DateOnly, b: DateOnly) { return Math.round((parseDate(a).getTime() - parseDate(b).getTime()) / 86400000) }
export function weekday(d: DateOnly) { return parseDate(d).getUTCDay() }
export function startOfWeek(d: DateOnly, weekStartsOn = 0) { const w = weekday(d); return addDays(d, -((w - weekStartsOn + 7) % 7)) }
export function startOfMonth(d: DateOnly) { return d.slice(0, 8) + '01' }
export function endOfMonth(d: DateOnly) { const x = parseDate(startOfMonth(d)); x.setUTCMonth(x.getUTCMonth() + 1); x.setUTCDate(0); return x.toISOString().slice(0, 10) }
export function addMonths(d: DateOnly, n: number) { const x = parseDate(startOfMonth(d)); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 10) }
export const today = (tz = ORG_TZ) => dateInTz(new Date(), tz)
export const nowISO = () => new Date().toISOString()

const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const monthName = (i: number, long = false) => long ? new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, i, 1))) : M[i]
export const weekdayName = (i: number) => W[i]
export function fmtDate(d?: DateOnly | null, o: { year?: boolean; weekday?: boolean } = {}) {
  if (!d) return '—'
  const x = parseDate(d)
  const s = `${o.weekday ? W[x.getUTCDay()] + ', ' : ''}${M[x.getUTCMonth()]} ${x.getUTCDate()}`
  return o.year === false ? s : o.year || x.getUTCFullYear() !== Number(today().slice(0, 4)) ? `${s}, ${x.getUTCFullYear()}` : s
}
export function fmtRange(a: DateOnly, b: DateOnly) {
  const x = parseDate(a), y = parseDate(b)
  const sameY = x.getUTCFullYear() === y.getUTCFullYear()
  if (a === b) return fmtDate(a, { year: true })
  if (sameY && x.getUTCMonth() === y.getUTCMonth()) return `${M[x.getUTCMonth()]} ${x.getUTCDate()}–${y.getUTCDate()}, ${y.getUTCFullYear()}`
  if (sameY) return `${M[x.getUTCMonth()]} ${x.getUTCDate()} – ${M[y.getUTCMonth()]} ${y.getUTCDate()}, ${y.getUTCFullYear()}`
  return `${fmtDate(a, { year: true })} – ${fmtDate(b, { year: true })}`
}
export function fmtDateTime(iso?: ISO, tz = ORG_TZ) { if (!iso) return '—'; return `${fmtDate(dateInTz(iso, tz))}, ${timeInTz(iso, tz)}` }
export function fmtTzAbbr(iso: ISO, tz: string) { return dtf(tz, { timeZoneName: 'short' }).formatToParts(new Date(iso)).find(p => p.type === 'timeZoneName')?.value ?? tz }
export function relTime(iso: ISO) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  const a = Math.abs(s), fut = s < 0
  const f = (n: number, u: string) => fut ? `in ${n}${u}` : `${n}${u} ago`
  if (a < 60) return fut ? 'in a moment' : 'just now'
  if (a < 3600) return f(Math.round(a / 60), 'm')
  if (a < 86400) return f(Math.round(a / 3600), 'h')
  if (a < 86400 * 7) return f(Math.round(a / 86400), 'd')
  return fmtDate(dateInTz(iso))
}
export function relDay(d: DateOnly) {
  const n = diffDays(d, today())
  if (n === 0) return 'Today'
  if (n === 1) return 'Tomorrow'
  if (n === -1) return 'Yesterday'
  if (n > 1 && n < 7) return `In ${n} days`
  if (n < 0 && n > -7) return `${-n} days ago`
  return fmtDate(d)
}

export const initials = (a: string, b = '') => (a[0] ?? '').toUpperCase() + (b[0] ?? '').toUpperCase()
export const fullName = (c: { firstName: string; lastName: string } | undefined) => c ? `${c.firstName} ${c.lastName}` : 'Unknown'
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-')
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')
export const titleCase = (s: string) => s.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
export function csv(rows: (string | number)[][]) { return rows.map(r => r.map(v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }).join(',')).join('\n') }
export function download(name: string, text: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
/** "Due in 2 days", "Due today", "Due Jan 4": relative words lower-cased after a prefix. */
export function dueLabel(d: DateOnly, prefix = 'Due ') { const r = relDay(d); return prefix + (/^(Today|Tomorrow|Yesterday|In )/.test(r) ? r.charAt(0).toLowerCase() + r.slice(1) : r) }
