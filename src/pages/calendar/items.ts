// Turns experiences, sessions, deadlines, payment schedules and tasks into one list of calendar items.
import type { DB, DivisionId, ISO, DateOnly, Session } from '@/data/types'
import { finance, core } from '@/services'
import { dateInTz, fullName, fmtMoney, addDays, today, ORG_TZ, zonedToISO, minutesInTz } from '@/lib/format'

export type CalType = 'retreat' | 'event' | 'class' | 'coaching' | 'football' | 'academy' | 'deadlines' | 'tasks'
export const TYPE_LABEL: Record<CalType, string> = { retreat: 'Retreats', event: 'Events', class: 'Classes', coaching: 'Coaching', football: 'Football', academy: 'Academy', deadlines: 'Deadlines', tasks: 'Tasks' }
export const ALL_TYPES = Object.keys(TYPE_LABEL) as CalType[]
export const SESSION_TYPE: Record<Session['kind'], CalType> = { fajr: 'class', training: 'coaching', consultation: 'coaching', football: 'football', academy: 'academy' }

export type ItemRef = { kind: 'session' | 'experience' | 'deadline' | 'task' | 'payment'; id: string; extra?: string }
export interface CalItem {
  key: string; type: CalType; title: string; division?: DivisionId
  allDay: boolean; startDate: DateOnly; endDate: DateOnly; start?: ISO; end?: ISO
  ref: ItemRef; href: string; staffIds: string[]; locationId?: string
  cancelled?: boolean; draft?: boolean; overdue?: boolean; sub?: string
  movable?: 'session' | 'event' | 'retreat'
}

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
export { hhmm }

/** Items that touch [from, to] (New York calendar dates). */
export function buildItems(d: DB, from: DateOnly, to: DateOnly): CalItem[] {
  const out: CalItem[] = []
  const now = new Date().toISOString()
  const t0 = today()
  const overlaps = (a: DateOnly, b: DateOnly) => a <= to && b >= from

  for (const e of d.experiences) {
    if (e.status === 'archived') continue
    const type: CalType = e.type === 'retreat' ? 'retreat' : e.type === 'academy' ? 'academy' : 'event'
    const timed = !!e.startTime && e.startDate === e.endDate
    let start: ISO | undefined, end: ISO | undefined, sd = e.startDate, ed = e.endDate
    if (timed) {
      start = zonedToISO(e.startDate, e.startTime!, e.timezone || ORG_TZ)
      end = zonedToISO(e.endDate, e.endTime ?? e.startTime!, e.timezone || ORG_TZ)
      if (end <= start) end = new Date(new Date(start).getTime() + 3600000).toISOString()
      sd = dateInTz(start); ed = dateInTz(end)
    }
    if (overlaps(sd, ed)) out.push({
      key: `exp:${e.id}`, type, title: e.title, division: e.division, allDay: !timed, startDate: sd, endDate: ed, start, end,
      ref: { kind: 'experience', id: e.id }, href: `/experiences/${e.id}`, staffIds: [e.leadId, ...e.facilitatorIds], locationId: e.locationId,
      cancelled: e.status === 'cancelled', draft: e.status === 'draft',
      movable: e.status === 'cancelled' || e.status === 'completed' || e.endDate < t0 ? undefined : e.startDate !== e.endDate ? 'retreat' : 'event',
    })
    if (e.applicationDeadline && e.applicationDeadline >= from && e.applicationDeadline <= to && e.status !== 'cancelled' && e.status !== 'completed') out.push({
      key: `dl:${e.id}`, type: 'deadlines', title: `Applications close: ${e.title}`, division: e.division, allDay: true, startDate: e.applicationDeadline, endDate: e.applicationDeadline,
      ref: { kind: 'deadline', id: e.id }, href: `/applications?experience=${e.id}`, staffIds: [e.leadId], locationId: e.locationId,
    })
  }

  for (const s of d.sessions) {
    const sd = dateInTz(s.start)
    if (sd < from || sd > to) continue
    let title = s.title
    if (s.clientId) { const cc = d.coachingClients.find(x => x.id === s.clientId); const c = cc && d.contacts.find(x => x.id === cc.contactId); if (c) title = `${s.title} · ${c.firstName}` }
    out.push({
      key: `ses:${s.id}`, type: SESSION_TYPE[s.kind], title, division: s.division, allDay: false, startDate: sd, endDate: dateInTz(s.end), start: s.start, end: s.end,
      ref: { kind: 'session', id: s.id }, href: sessionHref(s), staffIds: s.coachId ? [s.coachId] : [], locationId: s.locationId,
      cancelled: s.status === 'cancelled', movable: s.status === 'cancelled' || s.start < now ? undefined : 'session',
    })
  }

  for (const t of d.tasks) {
    if (!t.dueDate || t.status === 'done' || t.dueDate < from || t.dueDate > to) continue
    out.push({ key: `tsk:${t.id}`, type: 'tasks', title: t.title, division: t.division, allDay: true, startDate: t.dueDate, endDate: t.dueDate, ref: { kind: 'task', id: t.id }, href: `/operations?task=${t.id}`, staffIds: t.assigneeId ? [t.assigneeId] : [], overdue: t.dueDate < t0 })
  }

  // Payment deadlines are finance data: only for roles that can read finance.
  if (core.can('finance.read', d)) {
    for (const inv of d.invoices) {
      if (inv.status === 'void' || inv.status === 'draft') continue
      const c = d.contacts.find(x => x.id === inv.contactId)
      const rows = inv.schedule.length ? finance.scheduleState(inv, d).filter(s => !s.paid).map(s => ({ id: s.id, label: s.label, due: s.due, left: s.amount - s.covered }))
        : (() => { const bal = finance.invoiceBalance(inv, d); return bal > 0 ? [{ id: 'due', label: 'Balance', due: inv.dueDate, left: bal }] : [] })()
      for (const r of rows) {
        if (r.due < from || r.due > to) continue
        out.push({ key: `pay:${inv.id}:${r.id}`, type: 'deadlines', title: `Payment due: ${fullName(c)}`, sub: `${r.label} · ${fmtMoney({ amount: r.left, currency: inv.currency })}`, division: inv.division, allDay: true, startDate: r.due, endDate: r.due, ref: { kind: 'payment', id: inv.id, extra: r.id }, href: `/finance?tab=outstanding&invoice=${inv.id}`, staffIds: [], overdue: r.due < t0 })
      }
    }
  }
  return out
}

export function sessionHref(s: Session) {
  if (s.kind === 'football') return '/football'
  if (s.clientId) return `/strength/clients/${s.clientId}`
  if (s.kind === 'academy') return '/academy'
  return '/strength'
}

export const sortItems = (a: CalItem, b: CalItem) => (a.allDay === b.allDay ? 0 : a.allDay ? -1 : 1) || (a.start ?? '').localeCompare(b.start ?? '') || a.title.localeCompare(b.title)
export const itemColor = (i: CalItem) => i.division ? `var(--div-${i.division})` : 'var(--text-3)'
export const covers = (i: CalItem, day: DateOnly) => i.startDate <= day && i.endDate >= day
export const startMin = (i: CalItem) => i.start ? minutesInTz(i.start) : 0
export const endMin = (i: CalItem) => { if (!i.end) return 0; const m = minutesInTz(i.end); return i.endDate > i.startDate ? 24 * 60 : m }
export const days = (from: DateOnly, n: number) => Array.from({ length: n }, (_, k) => addDays(from, k))

/** Lane layout for all-day spans within a run of days (a week row). */
export function spanLanes(items: CalItem[], weekDays: DateOnly[]) {
  const first = weekDays[0], last = weekDays[weekDays.length - 1]
  const segs = items.filter(i => i.allDay && i.startDate !== i.endDate && i.startDate <= last && i.endDate >= first)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || b.endDate.localeCompare(a.endDate))
    .map(i => ({ item: i, c0: Math.max(0, weekDays.indexOf(i.startDate < first ? first : i.startDate)), c1: weekDays.indexOf(i.endDate > last ? last : i.endDate), contL: i.startDate < first, contR: i.endDate > last, lane: 0 }))
  const laneEnds: number[] = []
  for (const s of segs) { let l = laneEnds.findIndex(e => e < s.c0); if (l < 0) { l = laneEnds.length; laneEnds.push(s.c1) } else laneEnds[l] = s.c1; s.lane = l }
  return { segs, lanes: laneEnds.length }
}

/** Side-by-side columns for overlapping timed blocks in one day. */
export function blockLayout(items: CalItem[]) {
  const sorted = [...items].sort((a, b) => startMin(a) - startMin(b) || endMin(b) - endMin(a))
  const out: { item: CalItem; col: number; cols: number }[] = []
  let cluster: { item: CalItem; col: number; cols: number }[] = [], clusterEnd = -1, colEnds: number[] = []
  const flush = () => { const n = colEnds.length; cluster.forEach(c => c.cols = n); out.push(...cluster); cluster = []; colEnds = [] }
  for (const it of sorted) {
    const s = startMin(it), e = Math.max(endMin(it), s + 20)
    if (s >= clusterEnd && cluster.length) flush()
    let col = colEnds.findIndex(x => x <= s); if (col < 0) { col = colEnds.length; colEnds.push(e) } else colEnds[col] = e
    cluster.push({ item: it, col, cols: 1 }); clusterEnd = Math.max(clusterEnd, e)
  }
  flush()
  return out
}
