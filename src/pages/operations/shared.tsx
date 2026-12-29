// Small helpers shared by the Operations views (tasks, projects, documents).
import type { DB, Ref, Task, TaskStatus, Priority, DivisionId } from '@/data/types'
import { A } from '@/ui/kit'
import { useDB } from '@/data/db'
import { diffDays, today, relDay } from '@/lib/format'

export const STATUSES: { id: TaskStatus; label: string; tone: string }[] = [
  { id: 'todo', label: 'To do', tone: 'neutral' },
  { id: 'in-progress', label: 'In progress', tone: 'warn' },
  { id: 'blocked', label: 'Blocked', tone: 'bad' },
  { id: 'done', label: 'Done', tone: 'ok' },
]
export const PRIORITIES: Priority[] = ['urgent', 'high', 'medium', 'low']
export const PRIORITY_RANK: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 }
export const DIVISIONS: { id: DivisionId; name: string }[] = [{ id: 'soul', name: 'Sahra & Soul' }, { id: 'strength', name: 'Sahra & Strength' }, { id: 'strikers', name: 'Soul Strikers FC' }, { id: 'academy', name: 'Sahra Academy' }]
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Where a linked record lives and what to call it. */
export function relatedInfo(r: Ref | undefined, d: DB): { label: string; to?: string; kind: string } | null {
  if (!r) return null
  switch (r.type) {
    case 'experience': { const e = d.experiences.find(x => x.id === r.id); return { kind: 'Experience', label: e?.title ?? 'Experience', to: `/experiences/${r.id}` } }
    case 'email': { const e = d.emailCampaigns.find(x => x.id === r.id); return { kind: 'Email', label: e?.name ?? 'Email draft', to: `/marketing?tab=email&id=${r.id}` } }
    case 'contact': { const c = d.contacts.find(x => x.id === r.id); return { kind: 'Contact', label: c ? `${c.firstName} ${c.lastName}` : 'Contact', to: `/community/${r.id}` } }
    case 'application': { const a = d.applications.find(x => x.id === r.id); return { kind: 'Application', label: a?.ref ?? 'Application', to: `/applications/${r.id}` } }
    case 'invoice': { const i = d.invoices.find(x => x.id === r.id); return { kind: 'Invoice', label: i?.number ?? 'Invoice', to: `/finance?tab=invoices&invoice=${r.id}` } }
    case 'campaign': { const c = d.campaigns.find(x => x.id === r.id); return { kind: 'Campaign', label: c?.name ?? 'Campaign', to: `/marketing?campaign=${r.id}` } }
    case 'thread': { const t = d.threads.find(x => x.id === r.id); return { kind: 'Inbox', label: t?.subject ?? 'Conversation', to: `/inbox?thread=${r.id}` } }
    default: return { kind: cap(r.type), label: cap(r.type) }
  }
}
export function RelatedLink({ r, withKind }: { r?: Ref; withKind?: boolean }) {
  const info = useDB(d => relatedInfo(r, d), [r?.type, r?.id])
  if (!info) return <span className="faint">—</span>
  const body = <>{withKind && <span className="faint">{info.kind}: </span>}{info.label}</>
  return info.to ? <span onClick={e => e.stopPropagation()} className="ellipsis" style={{ minWidth: 0 }}><A to={info.to} className="ops-link">{body}</A></span> : <span className="ellipsis">{body}</span>
}

export const isOverdue = (t: Task) => !!t.dueDate && t.status !== 'done' && t.dueDate < today()
export function Due({ t }: { t: Task }) {
  if (!t.dueDate) return <span className="faint">No date</span>
  const over = isOverdue(t)
  return <span className="tnum" style={{ color: over ? 'var(--bad)' : t.dueDate === today() && t.status !== 'done' ? 'var(--warn)' : undefined, fontWeight: over ? 550 : undefined }} title={t.dueDate}>{over ? `Overdue · ${relDay(t.dueDate)}` : relDay(t.dueDate)}</span>
}
export const daysFromToday = (date: string) => diffDays(date, today())

export function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
export function offsetLabel(n: number) {
  if (n === 0) return 'On the anchor date'
  const a = Math.abs(n)
  return `${a} day${a === 1 ? '' : 's'} ${n < 0 ? 'before' : 'after'}`
}

/** Scoped styles for the Operations area. */
export const OPS_CSS = `
.ops-link { text-decoration: underline; text-decoration-color: var(--line-2); text-underline-offset: 2px }
.ops-link:hover { text-decoration-color: currentColor }
.ops-trow { display: grid; grid-template-columns: 22px minmax(0, 1fr) 96px 120px 28px 130px; align-items: center; gap: 10px; padding: 7px 14px; min-height: 44px; cursor: pointer; transition: background var(--t) }
.ops-trow:hover { background: var(--surface-2) }
.ops-trow + .ops-trow { border-top: 1px solid var(--line) }
.ops-trow .ttl { display: flex; flex-direction: column; min-width: 0 }
.ops-trow .ttl .m { display: flex; gap: 8px; align-items: center; font-size: 11.5px; color: var(--text-3); min-width: 0; flex-wrap: nowrap; overflow: hidden }
.ops-trow.done .ttl > .t { color: var(--text-3); text-decoration: line-through }
.ops-tick { width: 18px; height: 18px; border-radius: 50%; border: 1.5px solid var(--line-2); background: var(--raised); display: grid; place-items: center; cursor: pointer; padding: 0; color: #fff }
.ops-tick:hover { border-color: var(--olive) } .ops-tick.on { background: var(--olive); border-color: var(--olive) } .ops-tick.prog { border-color: var(--warn); background: color-mix(in srgb, var(--warn) 18%, var(--raised)) } .ops-tick.blk { border-color: var(--bad) }
.ops-tick svg { width: 11px; height: 11px }
.ops-ghead { display: flex; align-items: center; gap: 8px; padding: 8px 14px; background: var(--surface-2); border-bottom: 1px solid var(--line); font-size: 12px; font-weight: 600; color: var(--text-2) }
.ops-ghead .count { color: var(--text-3); font-weight: 400 }
.ops-st { border: 0; background: none; padding: 0; cursor: pointer }
.ops-folders button { display: flex; align-items: center; gap: 8px; width: 100%; height: 32px; padding: 0 10px; border: 0; background: none; border-radius: 6px; cursor: pointer; text-align: left; font-size: 13px; color: var(--text-2) }
.ops-folders button:hover { background: var(--surface-2); color: var(--text) }
.ops-folders button[aria-current='true'] { background: var(--surface-2); color: var(--text); font-weight: 550 }
.ops-folders button .c { margin-left: auto; font-size: 11px; color: var(--text-3) }
.ops-docs { display: grid; grid-template-columns: 220px minmax(0, 1fr) 320px; gap: 16px; align-items: start }
@media (max-width: 1200px) { .ops-docs { grid-template-columns: 200px minmax(0, 1fr) } .ops-docs > .ops-prev { grid-column: 1 / -1 } }
@media (max-width: 760px) { .ops-docs { grid-template-columns: minmax(0, 1fr) } .ops-trow { grid-template-columns: 22px minmax(0, 1fr) auto; } .ops-trow .hm { display: none } }
.ops-tpl { text-align: left; border: 1px solid var(--line); border-radius: 9px; background: var(--raised); padding: 10px 12px; cursor: pointer; transition: border-color var(--t), background var(--t) }
.ops-tpl:hover { border-color: var(--line-2) } .ops-tpl[aria-pressed='true'] { border-color: var(--olive); background: var(--olive-soft) }
.ops-cal .ev { --dc: var(--text-3) }
`
