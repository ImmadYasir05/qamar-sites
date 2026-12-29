import { useMemo, useState, type ReactNode } from 'react'
import type { Task, TaskStatus } from '@/data/types'
import { Seg, SearchInput, Kanban, Status, UserAvatar, DivDot, Empty, Menu, Btn, useLocalState, Panel } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB } from '@/data/db'
import { setQuery } from '@/lib/router'
import { useScope, inScope } from '@/shell/division'
import { addDays, addMonths, startOfMonth, startOfWeek, today, fmtDate, monthName, parseDate, weekdayName, diffDays, cx, plural } from '@/lib/format'
import { STATUSES, PRIORITIES, PRIORITY_RANK, DIVISIONS, cap, RelatedLink, Due, isOverdue } from './shared'
import { changeStatus } from './TaskDrawer'

export type TaskView = 'list' | 'kanban' | 'calendar' | 'mine' | 'upcoming' | 'completed'
const VIEWS: { id: TaskView; label: string; icon: string }[] = [
  { id: 'list', label: 'List', icon: 'list' }, { id: 'kanban', label: 'Board', icon: 'board' }, { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'mine', label: 'My tasks', icon: 'user' }, { id: 'upcoming', label: 'Next 14 days', icon: 'clock' }, { id: 'completed', label: 'Completed', icon: 'checkCircle' },
]
const open = (t: Task) => setQuery({ task: t.id })
const byDueThenPriority = (a: Task, b: Task) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]

/** Filters persisted per browser session. */
interface Filters { assignee: string; division: string; project: string; priority: string; q: string }
const EMPTY: Filters = { assignee: '', division: '', project: '', priority: '', q: '' }

export function TasksTab({ projectId }: { projectId?: string }) {
  const { scope } = useScope()
  const [view, setView] = useLocalState<TaskView>('ops.tasks.view', 'list')
  const [group, setGroup] = useLocalState<'status' | 'due'>('ops.tasks.group', 'status')
  const [f, setF] = useLocalState<Filters>('ops.tasks.filters', EMPTY)
  const me = useDB(d => d.settings.currentUserId)
  const users = useDB(d => d.users)
  const projects = useDB(d => d.projects)
  const all = useDB(d => d.tasks)
  const set = (p: Partial<Filters>) => setF({ ...f, ...p })

  const filtered = useMemo(() => {
    const q = f.q.trim().toLowerCase()
    return all.filter(t =>
      (projectId ? t.projectId === projectId : inScope(scope, t.division)) &&
      (!f.assignee || (f.assignee === '_none' ? !t.assigneeId : t.assigneeId === f.assignee)) &&
      (!f.division || t.division === f.division) &&
      (projectId || !f.project || (f.project === '_none' ? !t.projectId : t.projectId === f.project)) &&
      (!f.priority || t.priority === f.priority) &&
      (!q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)))
  }, [all, f, scope, projectId])

  const active = Object.entries(f).filter(([k, v]) => v && !(projectId && k === 'project')).length

  let body: ReactNode
  if (view === 'kanban') body = <Board tasks={filtered.filter(t => t.status !== 'done' || !t.completedAt || diffDays(today(), t.completedAt.slice(0, 10)) <= 14)} />
  else if (view === 'calendar') body = <TaskCalendar tasks={filtered} />
  else if (view === 'mine') body = <GroupedList tasks={filtered.filter(t => t.assigneeId === me && t.status !== 'done')} mode="due" empty={<Empty icon="checks" title="Nothing assigned to you" body="Tasks assigned to you across every division appear here." />} />
  else if (view === 'upcoming') body = <GroupedList tasks={filtered.filter(t => t.status !== 'done' && t.dueDate && t.dueDate >= today() && t.dueDate <= addDays(today(), 14))} mode="day" empty={<Empty icon="calendar" title="No deadlines in the next 14 days" />} />
  else if (view === 'completed') body = <GroupedList tasks={filtered.filter(t => t.status === 'done').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))} mode="flat" empty={<Empty icon="checkCircle" title="No completed tasks match" />} />
  else body = <GroupedList tasks={filtered} mode={group} empty={<Empty icon="search" title="No tasks match" body="Clear a filter or create a task." />} />

  return <div>
    <div className="filters">
      <Seg label="Task view" value={view} onChange={setView} options={VIEWS.map(v => ({ id: v.id, label: <span className="row gap4"><Icon name={v.icon} size={14} /><span className={v.id === 'list' || v.id === 'kanban' ? undefined : 'hide-m'}>{v.label}</span></span> }))} />
      {view === 'list' && <Seg label="Group by" value={group} onChange={setGroup} options={[{ id: 'status', label: 'By status' }, { id: 'due', label: 'By due date' }]} />}
      <SearchInput value={f.q} onChange={q => set({ q })} placeholder="Search tasks" className="grow" />
    </div>
    <div className="filters">
      <select className="select sm" style={{ width: 'auto' }} value={f.assignee} onChange={e => set({ assignee: e.target.value })} aria-label="Assignee"><option value="">Anyone</option><option value="_none">Unassigned</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}{u.id === me ? ' (you)' : ''}</option>)}</select>
      <select className="select sm" style={{ width: 'auto' }} value={f.division} onChange={e => set({ division: e.target.value })} aria-label="Division" disabled={scope !== 'all'} title={scope !== 'all' ? 'The sidebar division switcher already limits this view' : undefined}><option value="">All divisions</option>{DIVISIONS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
      {!projectId && <select className="select sm" style={{ width: 'auto' }} value={f.project} onChange={e => set({ project: e.target.value })} aria-label="Project"><option value="">All projects</option><option value="_none">No project</option>{projects.filter(p => inScope(scope, p.division)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
      <select className="select sm" style={{ width: 'auto' }} value={f.priority} onChange={e => set({ priority: e.target.value })} aria-label="Priority"><option value="">Any priority</option>{PRIORITIES.map(p => <option key={p} value={p}>{cap(p)}</option>)}</select>
      {active > 0 && <Btn size="sm" variant="ghost" icon="x" onClick={() => setF(EMPTY)}>Clear filters</Btn>}
      <span className="end small faint tnum">{plural(filtered.filter(t => t.status !== 'done').length, 'open task')}{filtered.some(isOverdue) && <> · <span style={{ color: 'var(--bad)' }}>{filtered.filter(isOverdue).length} overdue</span></>}</span>
    </div>
    {body}
  </div>
}

// ------------------------------------------------------------ list
function StatusTick({ t }: { t: Task }) {
  const cls = t.status === 'done' ? 'on' : t.status === 'in-progress' ? 'prog' : t.status === 'blocked' ? 'blk' : ''
  return <button className={cx('ops-tick', cls)} title={t.status === 'done' ? 'Reopen' : 'Mark complete'} aria-label={t.status === 'done' ? 'Reopen task' : 'Mark task complete'} onClick={e => { e.stopPropagation(); changeStatus(t.id, t.status === 'done' ? 'todo' : 'done') }}>{t.status === 'done' && <Icon name="check" />}</button>
}
function StatusMenu({ t }: { t: Task }) {
  return <span onClick={e => e.stopPropagation()}><Menu items={[{ header: 'Set status' }, ...STATUSES.map(s => ({ label: s.label, icon: s.id === t.status ? 'check' : 'dot', perm: 'tasks.write' as const, onClick: () => changeStatus(t.id, s.id) }))]} trigger={p => <button className="ops-st" {...p} title="Change status"><Status value={t.status} /></button>} /></span>
}
export function TaskRow({ t }: { t: Task }) {
  const project = useDB(d => d.projects.find(p => p.id === t.projectId), [t.projectId])
  const blocked = useDB(d => t.dependsOn.some(id => { const x = d.tasks.find(y => y.id === id); return x && x.status !== 'done' }), [t])
  return <div className={cx('ops-trow', t.status === 'done' && 'done')} role="button" tabIndex={0} onClick={() => open(t)} onKeyDown={e => { if (e.key === 'Enter') open(t) }}>
    <StatusTick t={t} />
    <div className="ttl">
      <span className="t ellipsis">{t.title}</span>
      <span className="m"><DivDot id={t.division} />{project && <span className="ellipsis">{project.name}</span>}{t.related && <><span>·</span><RelatedLink r={t.related} /></>}{t.subtasks.length > 0 && <span className="row gap4" title="Checklist"><Icon name="checks" size={12} />{t.subtasks.filter(s => s.done).length}/{t.subtasks.length}</span>}{t.comments.length > 0 && <span className="row gap4" title="Comments"><Icon name="mail" size={12} />{t.comments.length}</span>}{blocked && t.status !== 'done' && <span style={{ color: 'var(--bad)' }} className="row gap4"><Icon name="lock" size={12} />Waiting on a dependency</span>}{t.source === 'automation' && <span title="Created by an automation"><Icon name="bolt" size={12} /></span>}</span>
    </div>
    <span className="hm"><StatusMenu t={t} /></span>
    <span className="hm">{t.priority === 'medium' || t.priority === 'low' ? <span className="faint small">{cap(t.priority)}</span> : <Status value={t.priority} />}</span>
    <span className="hm"><UserAvatar id={t.assigneeId} /></span>
    <span className="small" style={{ textAlign: 'right' }}><Due t={t} /></span>
  </div>
}
function bucketOf(t: Task): [string, string] {
  if (!t.dueDate) return ['9', 'No due date']
  if (t.status !== 'done' && t.dueDate < today()) return ['0', 'Overdue']
  const n = diffDays(t.dueDate, today())
  if (n === 0) return ['1', 'Today']
  if (n === 1) return ['2', 'Tomorrow']
  if (n <= 7) return ['3', 'This week']
  if (n <= 30) return ['4', 'Later this month']
  return ['5', 'Later']
}
function GroupedList({ tasks, mode, empty }: { tasks: Task[]; mode: 'status' | 'due' | 'day' | 'flat'; empty: ReactNode }) {
  const [collapsed, setCollapsed] = useState<string[]>(['done'])
  if (!tasks.length) return <div className="panel">{empty}</div>
  let groups: { key: string; label: ReactNode; items: Task[] }[]
  if (mode === 'flat') groups = [{ key: 'all', label: '', items: tasks }]
  else if (mode === 'status') groups = STATUSES.map(s => ({ key: s.id, label: <Status value={s.id} />, items: tasks.filter(t => t.status === s.id).sort(s.id === 'done' ? (a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '') : byDueThenPriority) })).filter(g => g.items.length)
  else if (mode === 'day') { const m = new Map<string, Task[]>(); [...tasks].sort(byDueThenPriority).forEach(t => m.set(t.dueDate!, [...(m.get(t.dueDate!) ?? []), t])); groups = [...m.entries()].map(([k, items]) => ({ key: k, label: <span>{fmtDate(k, { weekday: true })} <span className="faint" style={{ fontWeight: 400 }}>· {diffDays(k, today()) === 0 ? 'Today' : diffDays(k, today()) === 1 ? 'Tomorrow' : `in ${diffDays(k, today())} days`}</span></span>, items })) }
  else { const m = new Map<string, { label: string; items: Task[] }>(); [...tasks].sort(byDueThenPriority).forEach(t => { const [k, l] = bucketOf(t); const g = m.get(k) ?? { label: l, items: [] }; g.items.push(t); m.set(k, g) }); groups = [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, g]) => ({ key: k, label: <span style={{ color: k === '0' ? 'var(--bad)' : undefined }}>{g.label}</span>, items: g.items })) }
  const toggle = (k: string) => setCollapsed(c => c.includes(k) ? c.filter(x => x !== k) : [...c, k])
  return <div className="panel" style={{ overflow: 'hidden' }}>
    {groups.map(g => { const shut = mode === 'status' && collapsed.includes(g.key); return <div key={g.key}>
      {mode !== 'flat' && <button className="ops-ghead" style={{ width: '100%', border: 0, cursor: 'pointer', textAlign: 'left' }} onClick={() => toggle(g.key)} aria-expanded={!shut}><Icon name={shut ? 'chevron' : 'chevronDown'} size={13} />{g.label}<span className="count">{g.items.length}</span></button>}
      {!shut && g.items.map(t => <TaskRow key={t.id} t={t} />)}
    </div> })}
  </div>
}

// ------------------------------------------------------------ board
function Board({ tasks }: { tasks: Task[] }) {
  return <Kanban<Task> lanes={STATUSES.map(s => ({ id: s.id, label: s.label, tone: s.tone === 'neutral' ? undefined : s.tone }))} items={[...tasks].sort(byDueThenPriority)} laneOf={t => t.status} keyOf={t => t.id}
    onMove={(t, lane) => changeStatus(t.id, lane as TaskStatus)} onOpen={open}
    render={t => <>
      <div className="t">{t.title}</div>
      <div className="m"><DivDot id={t.division} /><Due t={t} />{t.priority === 'urgent' || t.priority === 'high' ? <Status value={t.priority} /> : null}<span className="end"><UserAvatar id={t.assigneeId} /></span></div>
      {t.related && <div className="xs faint mt4 ellipsis"><RelatedLink r={t.related} withKind /></div>}
    </>} />
}

// ------------------------------------------------------------ calendar
function TaskCalendar({ tasks }: { tasks: Task[] }) {
  const weekStart = useDB(d => d.settings.weekStartsOn)
  const [month, setMonth] = useState(startOfMonth(today()))
  const first = startOfWeek(month, weekStart)
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i))
  const byDay = useMemo(() => { const m = new Map<string, Task[]>(); tasks.forEach(t => { if (t.dueDate) m.set(t.dueDate, [...(m.get(t.dueDate) ?? []), t]) }); m.forEach(v => v.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])); return m }, [tasks])
  const undated = tasks.filter(t => !t.dueDate && t.status !== 'done').length
  const m = parseDate(month)
  const trimmed = days[35].slice(0, 7) !== month.slice(0, 7) ? days.slice(0, 35) : days
  return <div className="col gap12">
    <div className="row">
      <h3 style={{ fontSize: 15 }}>{monthName(m.getUTCMonth(), true)} {m.getUTCFullYear()}</h3>
      <div className="row gap4 end"><Btn size="sm" icon="chevronLeft" title="Previous month" onClick={() => setMonth(addMonths(month, -1))} /><Btn size="sm" onClick={() => setMonth(startOfMonth(today()))}>Today</Btn><Btn size="sm" icon="chevron" title="Next month" onClick={() => setMonth(addMonths(month, 1))} /></div>
    </div>
    <div className="cal ops-cal">
      <div className="cal-grid">{Array.from({ length: 7 }, (_, i) => <div key={i} className="cal-dow">{weekdayName((i + weekStart) % 7)}</div>)}</div>
      <div className="cal-grid">{trimmed.map(day => { const list = byDay.get(day) ?? []; return <div key={day} className={cx('cal-day', day.slice(0, 7) !== month.slice(0, 7) && 'out', day === today() && 'today')}>
        <span className="dn">{Number(day.slice(8))}</span>
        {list.slice(0, 3).map(t => <button key={t.id} className={cx('ev', 'task')} style={{ ['--dc' as string]: t.division ? `var(--div-${t.division})` : 'var(--text-3)', opacity: t.status === 'done' ? .55 : 1, textDecoration: t.status === 'done' ? 'line-through' : undefined, color: isOverdue(t) ? 'var(--bad)' : undefined }} onClick={() => open(t)} title={`${t.title} · ${STATUSES.find(s => s.id === t.status)?.label}`}><i />{t.title}</button>)}
        {list.length > 3 && <DayMore tasks={list.slice(3)} />}
      </div> })}</div>
    </div>
    <div className="row wrap small faint gap12">{DIVISIONS.map(d => <span key={d.id} className="row gap4"><DivDot id={d.id} />{d.name}</span>)}{undated > 0 && <span className="end">{plural(undated, 'open task')} without a due date not shown</span>}</div>
  </div>
}
function DayMore({ tasks }: { tasks: Task[] }) {
  return <Menu items={tasks.map(t => ({ label: t.title, icon: t.status === 'done' ? 'check' : 'dot', onClick: () => open(t) }))} trigger={p => <button className="more" {...p}>+{tasks.length} more</button>} />
}

export function TaskSummary({ tasks }: { tasks: Task[] }) {
  const open = tasks.filter(t => t.status !== 'done')
  return <Panel title="Summary" tight>
    <div className="divide">
      {[['Open', open.length], ['Overdue', tasks.filter(isOverdue).length], ['Blocked', tasks.filter(t => t.status === 'blocked').length], ['Done', tasks.filter(t => t.status === 'done').length]].map(([k, v]) => <div key={k} className="list-row"><span className="grow muted">{k}</span><span className="tnum strong">{v}</span></div>)}
    </div>
  </Panel>
}
