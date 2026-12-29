import type { DB, DivisionId } from '@/data/types'
import { getDB } from '@/data/db'
import { addDays, today, startOfWeek, startOfMonth, endOfMonth, addMonths, dateInTz, diffDays } from '@/lib/format'
import type { Period } from './finance'
import { revenue, outstandingTotal } from './finance'

export type PeriodKey = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom'
export const PERIOD_LABEL: Record<PeriodKey, string> = { today: 'Today', week: 'This week', month: 'This month', quarter: 'This quarter', year: 'This year', custom: 'Custom range' }
export function periodFor(key: PeriodKey, custom?: { from: string; to: string }): Period {
  const t = today()
  switch (key) {
    case 'today': return { from: t, to: t, label: 'Today' }
    case 'week': return { from: startOfWeek(t), to: addDays(startOfWeek(t), 6), label: 'This week' }
    case 'month': return { from: startOfMonth(t), to: endOfMonth(t), label: 'This month' }
    case 'quarter': { const m = Number(t.slice(5, 7)) - 1; const qs = `${t.slice(0, 4)}-${String(m - (m % 3) + 1).padStart(2, '0')}-01`; return { from: qs, to: endOfMonth(addMonths(qs, 2)), label: 'This quarter' } }
    case 'year': return { from: `${t.slice(0, 4)}-01-01`, to: `${t.slice(0, 4)}-12-31`, label: 'This year' }
    case 'custom': return { from: custom?.from ?? addDays(t, -30), to: custom?.to ?? t, label: 'Custom range' }
  }
}
export function previous(p: Period): Period { const len = diffDays(p.to, p.from) + 1; return { from: addDays(p.from, -len), to: addDays(p.from, -1), label: 'Previous period' } }
export const inP = (iso: string, p: Period) => { const day = iso.length > 10 ? dateInTz(iso) : iso; return day >= p.from && day <= p.to }

export function dashboard(p: Period, division: DivisionId | 'all' = 'all', d: DB = getDB()) {
  const dv = (x?: DivisionId) => division === 'all' || x === division
  const now = new Date().toISOString(), t = today()
  const rev = revenue(p, { division }, d), prevRev = revenue(previous(p), { division }, d)
  const out = outstandingTotal(d)
  const outList = out.list.filter(o => dv(o.invoice.division))
  const apps = d.applications.filter(a => dv(a.division))
  const pending = apps.filter(a => ['new', 'under-review', 'info-requested'].includes(a.status))
  const upcomingExp = d.experiences.filter(e => dv(e.division) && e.status === 'published' && e.endDate >= t).sort((a, b) => a.startDate.localeCompare(b.startDate))
  const newContacts = d.contacts.filter(c => inP(c.createdAt, p) && (division === 'all' || c.divisions.includes(division)))
  const prevContacts = d.contacts.filter(c => inP(c.createdAt, previous(p)) && (division === 'all' || c.divisions.includes(division)))
  const activePasses = d.passes.filter(x => x.status === 'active' && (!x.expiresAt || x.expiresAt > now))
  const activeCoaching = d.coachingClients.filter(c => c.stage === 'active')
  const football = d.footballMembers.filter(m => m.status === 'active')
  const orders = d.orders.filter(o => inP(o.at, p))
  const deadlines = [
    ...d.experiences.filter(e => dv(e.division) && e.applicationDeadline && e.applicationDeadline >= t && e.status === 'published').map(e => ({ date: e.applicationDeadline!, label: `Applications close: ${e.title}`, href: `/experiences/${e.id}` })),
    ...d.tasks.filter(x => x.status !== 'done' && x.dueDate && dv(x.division) && x.priority !== 'low').map(x => ({ date: x.dueDate!, label: x.title, href: `/operations?task=${x.id}` })),
    ...outList.filter(o => o.nextDue && o.nextDue >= addDays(t, -14)).slice(0, 6).map(o => ({ date: o.nextDue!, label: `Payment due: ${o.invoice.number}`, href: `/finance?tab=invoices&invoice=${o.invoice.id}` })),
  ].sort((a, b) => a.date.localeCompare(b.date)).filter(x => x.date <= addDays(t, 21)).slice(0, 10)
  return { rev, prevRev, out: { ...out, list: outList }, apps, pending, upcomingExp, newContacts, prevContacts, activePasses, activeCoaching, football, orders, deadlines }
}

export function applicationFunnel(d: DB = getDB(), experienceId?: string) {
  const a = d.applications.filter(x => !experienceId || x.experienceId === experienceId)
  const c = (s: string[]) => a.filter(x => s.includes(x.status)).length
  return [{ label: 'Started (partial forms)', value: d.partials.filter(p => p.formKey === 'retreat-application').length + a.length }, { label: 'Submitted', value: a.length }, { label: 'Reviewed', value: a.length - c(['new']) }, { label: 'Accepted', value: c(['accepted']) }]
}
export function memberGrowth(months = 6, d: DB = getDB()) {
  const t = today(); const out: { key: string; total: number; added: number }[] = []
  for (let i = months - 1; i >= 0; i--) { const m = addMonths(t, -i); const end = endOfMonth(m); out.push({ key: m.slice(0, 7), total: d.contacts.filter(c => dateInTz(c.createdAt) <= end).length, added: d.contacts.filter(c => dateInTz(c.createdAt).slice(0, 7) === m.slice(0, 7)).length }) }
  return out
}
export function attendanceByWeek(kind: 'fajr' | 'football', weeks = 8, d: DB = getDB()) {
  const t = today(); const out: { key: string; value: number; sessions: number }[] = []
  for (let i = weeks - 1; i >= 0; i--) {
    const from = addDays(startOfWeek(t), -7 * i), to = addDays(from, 6)
    const ses = d.sessions.filter(s => s.kind === kind && dateInTz(s.start) >= from && dateInTz(s.start) <= to && s.start < new Date().toISOString())
    out.push({ key: from, value: d.attendance.filter(a => ses.some(s => s.id === a.sessionId)).length, sessions: ses.length })
  }
  return out
}
export function passUtilisation(d: DB = getDB()) {
  return d.passTypes.map(pt => { const ps = d.passes.filter(p => p.passTypeId === pt.id); const used = ps.reduce((a, p) => a + d.passUsage.filter(u => u.passId === p.id).length, 0); const avail = ps.reduce((a, p) => a + (p.creditsTotal ?? 0), 0); return { name: pt.name, sold: ps.length, used, avail, rate: pt.credits === null ? null : avail ? used / avail : 0 } })
}
export function taskCompletion(p: Period, d: DB = getDB()) {
  const due = d.tasks.filter(t => t.dueDate && t.dueDate >= p.from && t.dueDate <= p.to)
  return { due: due.length, done: due.filter(t => t.status === 'done').length, overdue: d.tasks.filter(t => t.status !== 'done' && t.dueDate && t.dueDate < today()).length }
}
