import type { DivisionId, InboxThread } from '@/data/types'
import { dateInTz, fmtDate, relTime, timeInTz, today } from '@/lib/format'

export const CATEGORIES: { id: InboxThread['category']; label: string; icon: string; division?: DivisionId }[] = [
  { id: 'retreats', label: 'Retreats', icon: 'compass', division: 'soul' },
  { id: 'fitness', label: 'Fitness', icon: 'dumbbell', division: 'strength' },
  { id: 'football', label: 'Football', icon: 'ball', division: 'strikers' },
  { id: 'academy', label: 'Academy', icon: 'book', division: 'academy' },
  { id: 'partnerships', label: 'Partnerships', icon: 'link' },
  { id: 'support', label: 'Support', icon: 'info' },
]
export const CHANNELS: Record<InboxThread['channel'], { label: string; short: string; icon: string; logged: boolean }> = {
  'website-form': { label: 'Website form', short: 'Website form', icon: 'globe', logged: false },
  email: { label: 'Email', short: 'Email', icon: 'mail', logged: false },
  'instagram-logged': { label: 'Instagram DM (logged manually)', short: 'Instagram (logged)', icon: 'instagram', logged: true },
  'whatsapp-logged': { label: 'WhatsApp (logged manually)', short: 'WhatsApp (logged)', icon: 'phone', logged: true },
}
/** Latest activity in a thread (message or internal note). Opening a thread doesn't change it. */
export function lastAt(t: InboxThread) {
  let m = t.messages[0]?.at ?? t.updatedAt
  for (const x of t.messages) if (x.at > m) m = x.at
  for (const n of t.notes) if (n.at > m) m = n.at
  return m
}
/** Message time for lists: clock time today, relative this week, date after that. Never "in 3h". */
export function msgTime(iso: string) {
  if (dateInTz(iso) === today()) return timeInTz(iso)
  if (new Date(iso).getTime() > Date.now()) return fmtDate(dateInTz(iso))
  return relTime(iso)
}
export function preview(t: InboxThread) {
  const last = [...t.messages].filter(m => !m.draft).sort((a, b) => b.at.localeCompare(a.at))[0]
  if (!last) return ''
  return (last.from === 'team' ? 'You: ' : '') + last.body
}

export const STYLE = `
.ibx { display: grid; grid-template-columns: 212px 340px minmax(0, 1fr); height: calc(100vh - var(--top) - 118px); min-height: 540px; border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); overflow: hidden }
.ibx-side { border-right: 1px solid var(--line); overflow-y: auto; padding: 8px; scrollbar-width: thin }
.ibx-sh { padding: 14px 8px 4px }
.ibx-nav { display: flex; align-items: center; gap: 9px; width: 100%; height: 30px; padding: 0 8px; border: 0; background: none; border-radius: 6px; color: var(--text-2); cursor: pointer; font-size: 13px; text-align: left; transition: background var(--t), color var(--t) }
.ibx-nav svg { width: 15px; height: 15px; flex: none; opacity: .85 }
.ibx-nav:hover { background: var(--surface-2); color: var(--text) }
.ibx-nav.on { background: var(--surface-2); color: var(--text); font-weight: 550 }
.ibx-nav .count { margin-left: auto; font-size: 11px; color: var(--text-3); font-variant-numeric: tabular-nums; font-weight: 400 }
.ibx-list { border-right: 1px solid var(--line); display: flex; flex-direction: column; min-width: 0; min-height: 0 }
.ibx-lh { padding: 10px 12px; border-bottom: 1px solid var(--line) }
.ibx-lb { flex: 1; overflow-y: auto; min-height: 0 }
.ibx-mf { display: none; gap: 6px; margin-top: 8px; flex-wrap: wrap } .ibx-mf .select { flex: 1 1 120px; width: auto }
.ibx-item { display: flex; gap: 8px; width: 100%; text-align: left; padding: 10px 12px 10px 8px; border: 0; border-bottom: 1px solid var(--line); border-left: 2px solid transparent; background: none; cursor: pointer; transition: background var(--t); color: inherit }
.ibx-item:hover { background: var(--surface-2) }
.ibx-item.on { background: var(--surface-2); border-left-color: var(--rust) }
.ibx-dot { width: 7px; height: 7px; border-radius: 50%; margin-top: 6px; flex: none; background: transparent }
.ibx-item.unread .ibx-dot { background: var(--rust) }
.ibx-name { font-size: 13px; color: var(--text-2) } .ibx-item.unread .ibx-name { font-weight: 650; color: var(--text) }
.ibx-subj { color: var(--text) } .ibx-item.unread .ibx-subj { font-weight: 550 }
.ibx-conv { display: flex; flex-direction: column; min-width: 0; min-height: 0 }
.ibx-blank { flex: 1; display: grid; place-items: center }
.ibx-th { padding: 12px 16px; border-bottom: 1px solid var(--line); display: flex; flex-direction: column; gap: 8px }
.ibx-th h2 { font-size: 15px; line-height: 1.3 }
.ibx-ctrl { display: flex; gap: 8px; flex-wrap: wrap; align-items: center } .ibx-ctrl .select { width: auto }
.ibx-body { flex: 1; overflow-y: auto; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; min-height: 0 }
.ibx-card { border: 1px solid var(--line); border-radius: 9px; background: var(--raised); padding: 10px 12px }
.ibx-stream { display: flex; flex-direction: column; gap: 10px }
.ibx-msg { max-width: min(560px, 86%); padding: 9px 12px; border-radius: 10px; background: var(--surface-2); border: 1px solid var(--line); font-size: 13.5px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere }
.ibx-msg.team { margin-left: auto; background: var(--olive-soft); border-color: transparent }
.ibx-msg.draft { margin-left: auto; background: var(--raised); border: 1px dashed var(--line-2) }
.ibx-meta { font-size: 11px; color: var(--text-3); margin-top: 3px; display: flex; gap: 6px; align-items: center; flex-wrap: wrap }
.ibx-msg-w.team .ibx-meta, .ibx-msg-w.draft .ibx-meta { justify-content: flex-end }
.ibx-note { background: var(--gold-soft); border: 1px solid color-mix(in srgb, var(--gold) 35%, transparent); border-radius: 8px; padding: 8px 12px; font-size: 13px; white-space: pre-wrap; overflow-wrap: anywhere }
.ibx-comp { border-top: 1px solid var(--line); padding: 10px 14px 12px; background: var(--surface) }
.ibx-comp.note .textarea { background: color-mix(in srgb, var(--gold-soft) 55%, var(--raised)) }
.ibx-back { display: none }
@media (max-width: 1180px) { .ibx { grid-template-columns: 300px minmax(0, 1fr) } .ibx-side { display: none } .ibx-mf { display: flex } }
@media (max-width: 760px) {
  .ibx { display: block; height: auto; min-height: 0; border: 0; background: none; overflow: visible }
  .ibx-list, .ibx-conv { border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); overflow: hidden }
  .ibx.has-thread .ibx-list { display: none } .ibx:not(.has-thread) .ibx-conv { display: none }
  .ibx-lb, .ibx-body { overflow: visible }
  .ibx-item { min-height: 64px }
  .ibx-back { display: inline-flex }
  .ibx-ctrl .select, .ibx-mf .select { height: 36px }
  .ibx-msg { max-width: 92% }
}
`
