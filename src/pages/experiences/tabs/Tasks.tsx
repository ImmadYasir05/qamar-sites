import { useState } from 'react'
import type { Experience, Task, TaskStatus } from '@/data/types'
import { useDB } from '@/data/db'
import { workspace, core } from '@/services'
import { Btn, Badge, Status, Progress, Seg, Panel, Empty, UserAvatar, attempt, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { NewTask } from '@/shell/QuickCreate'
import { relDay, today, cx } from '@/lib/format'
import { projectFor } from '../shared'

const GROUPS: { id: TaskStatus; label: string }[] = [{ id: 'blocked', label: 'Blocked' }, { id: 'in-progress', label: 'In progress' }, { id: 'todo', label: 'To do' }, { id: 'done', label: 'Done' }]
const PRI_RANK = { urgent: 0, high: 1, medium: 2, low: 3 }

export function TasksTab({ e }: { e: Experience }) {
  const [adding, setAdding] = useState(false)
  const [mine, setMine] = useState<'all' | 'mine'>('all')
  const [showDone, setShowDone] = useState(false)
  const data = useDB(d => {
    const tasks = d.tasks.filter(t => t.related?.type === 'experience' && t.related.id === e.id)
    return { tasks, me: d.settings.currentUserId, blocked: Object.fromEntries(tasks.map(t => [t.id, workspace.blockedBy(t, d).map(x => x.title)])), users: Object.fromEntries(d.users.map(u => [u.id, u.name])), project: d.projects.find(p => p.experienceId === e.id), canWrite: core.can('tasks.write', d) }
  }, [e.id])
  const list = data.tasks.filter(t => mine === 'all' || t.assigneeId === data.me)
  const done = data.tasks.filter(t => t.status === 'done').length
  const overdue = data.tasks.filter(t => t.status !== 'done' && t.dueDate && t.dueDate < today()).length
  const setStatus = (t: Task, s: TaskStatus) => {
    const prev = t.status
    if (attempt(() => { workspace.setTaskStatus(t.id, s); return true })) toast(s === 'done' ? `Done: ${t.title}` : `Moved to ${GROUPS.find(g => g.id === s)?.label.toLowerCase()}`, { action: { label: 'Undo', onClick: () => attempt(() => workspace.setTaskStatus(t.id, prev)) } })
  }

  return <div className="col gap16">
    <div className="stats">
      <div className="stat"><div className="k">Progress</div><div className="v">{done}<span className="faint" style={{ fontSize: 14 }}> / {data.tasks.length}</span></div><div className="d"><Progress value={done} max={data.tasks.length} /></div></div>
      <div className="stat"><div className="k">Open</div><div className="v">{data.tasks.length - done}</div><div className="d">{data.tasks.filter(t => t.status === 'in-progress').length} in progress</div></div>
      <div className="stat"><div className="k">Blocked</div><div className="v" style={{ color: data.tasks.some(t => t.status === 'blocked' || (t.status !== 'done' && data.blocked[t.id]?.length)) ? 'var(--bad)' : undefined }}>{data.tasks.filter(t => t.status === 'blocked' || (t.status !== 'done' && data.blocked[t.id]?.length)).length}</div><div className="d">Waiting on another task or a third party</div></div>
      <div className="stat"><div className="k">Overdue</div><div className="v" style={{ color: overdue ? 'var(--bad)' : undefined }}>{overdue}</div><div className="d">{data.project ? `Project: ${data.project.name}` : 'No project linked'}</div></div>
    </div>
    <div className="row wrap gap8">
      <Seg value={mine} onChange={setMine} options={[{ id: 'all', label: 'Everyone' }, { id: 'mine', label: 'Assigned to me' }]} />
      <span className="grow" />
      <Btn size="sm" variant="primary" icon="plus" perm="tasks.write" onClick={() => setAdding(true)}>Add task</Btn>
    </div>
    {!data.tasks.length ? <div className="panel"><Empty icon="checks" title="No tasks yet" body="Tasks linked to this experience appear here, including ones created when applications are accepted." action={<Btn icon="plus" perm="tasks.write" onClick={() => setAdding(true)}>Add task</Btn>} /></div>
      : GROUPS.map(g => {
        const rows = list.filter(t => t.status === g.id).sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9') || PRI_RANK[a.priority] - PRI_RANK[b.priority])
        if (!rows.length || (g.id === 'done' && !showDone && rows.length)) return g.id === 'done' && rows.length ? <button key={g.id} type="button" className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => setShowDone(true)}><Icon name="chevronDown" />Show {rows.length} done</button> : null
        return <Panel key={g.id} title={<span className="row gap8"><Status value={g.id} label={g.label} /><span className="faint xs">{rows.length}</span></span>} tight actions={g.id === 'done' ? <Btn size="xs" variant="ghost" onClick={() => setShowDone(false)}>Hide</Btn> : undefined}>
          <div className="divide">{rows.map(t => { const waits = data.blocked[t.id] ?? []; const od = t.status !== 'done' && t.dueDate && t.dueDate < today(); return <div key={t.id} className="list-row" style={{ alignItems: 'flex-start' }}>
            <input type="checkbox" aria-label={`Mark ${t.title} done`} style={{ width: 16, height: 16, marginTop: 3, accentColor: 'var(--olive)' }} checked={t.status === 'done'} disabled={!data.canWrite} onChange={() => setStatus(t, t.status === 'done' ? 'todo' : 'done')} />
            <div className="grow" style={{ minWidth: 0 }}>
              <div className={cx('small strong', t.status === 'done' && 'faint')} style={{ textDecoration: t.status === 'done' ? 'line-through' : undefined }}>{t.title}</div>
              <div className="xs faint row wrap gap8 mt4">
                {t.priority === 'urgent' || t.priority === 'high' ? <Badge tone={t.priority === 'urgent' ? 'bad' : 'warn'} plain>{t.priority === 'urgent' ? 'Urgent' : 'High'}</Badge> : null}
                {t.subtasks.length > 0 && <span><Icon name="checks" size={12} style={{ verticalAlign: -2 }} /> {t.subtasks.filter(s => s.done).length}/{t.subtasks.length}</span>}
                {t.source === 'automation' && <span>From an automation</span>}
                {t.description && <span className="ellipsis" style={{ maxWidth: 360 }}>{t.description}</span>}
              </div>
              {waits.length > 0 && t.status !== 'done' && <div className="xs mt4" style={{ color: 'var(--bad)' }}><Icon name="link" size={12} style={{ verticalAlign: -2 }} /> Waiting on: {waits.join(', ')}</div>}
            </div>
            <div className="row gap8" style={{ flex: 'none' }}>
              {t.dueDate && <span className="xs tnum" style={{ color: od ? 'var(--bad)' : 'var(--text-3)' }}>{od && <Icon name="warn" size={11} style={{ verticalAlign: -1 }} />} {relDay(t.dueDate)}</span>}
              <UserAvatar id={t.assigneeId} />
              <select className="select sm hide-m" style={{ width: 118 }} aria-label="Status" value={t.status} disabled={!data.canWrite} onChange={ev => setStatus(t, ev.target.value as TaskStatus)}>{GROUPS.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
            </div>
          </div> })}</div>
        </Panel>
      })}
    {adding && <NewTask onClose={() => setAdding(false)} defaults={{ related: { type: 'experience', id: e.id }, division: e.division, projectId: projectFor(e.id), assigneeId: e.leadId }} />}
  </div>
}
