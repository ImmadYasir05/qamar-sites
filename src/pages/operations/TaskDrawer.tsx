import { useEffect, useMemo, useState } from 'react'
import type { Task, TaskStatus, Priority, DivisionId } from '@/data/types'
import { Drawer, Btn, Field, UserSelect, UserAvatar, Status, Badge, Callout, Timeline, attempt, confirm, toast, MoreMenu, Empty } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB, getDB } from '@/data/db'
import { core, workspace } from '@/services'
import { uid } from '@/lib/ids'
import { relTime, fmtDate } from '@/lib/format'
import { STATUSES, PRIORITIES, DIVISIONS, cap, RelatedLink, Due } from './shared'

/** Saves a cloned copy of the store task with a patch applied. Never mutates the store object. */
export function commitTask(id: string, recipe: (t: Task) => void, msg?: string) {
  const cur = getDB().tasks.find(x => x.id === id)
  if (!cur) return
  const next = structuredClone(cur)
  recipe(next)
  return attempt(() => workspace.saveTask(next), msg)
}

/** Changes a task's status, warning first when completing a task whose dependencies are still open. */
export async function changeStatus(id: string, status: TaskStatus) {
  const t = getDB().tasks.find(x => x.id === id)
  if (!t || t.status === status) return
  if (status === 'done') {
    const open = workspace.blockedBy(t)
    if (open.length) {
      const ok = await confirm({ title: 'Dependencies are still open', body: <>This task depends on {open.length === 1 ? 'a task that is' : `${open.length} tasks that are`} not done yet: <strong>{open.map(o => o.title).join(', ')}</strong>. Complete it anyway?</>, confirmLabel: 'Complete anyway' })
      if (!ok) return
    }
  }
  commitTask(id, x => { x.status = status }, status === 'done' ? 'Task completed' : `Moved to ${STATUSES.find(s => s.id === status)?.label}`)
}

export async function removeTask(id: string, after?: () => void) {
  const t = getDB().tasks.find(x => x.id === id)
  if (!t) return
  const dependents = getDB().tasks.filter(x => x.dependsOn.includes(id))
  const ok = await confirm({ title: 'Delete this task?', body: <>“{t.title}” will be removed{dependents.length ? <>, and {dependents.length} other task{dependents.length > 1 ? 's' : ''} will lose this dependency</> : ''}. You can undo straight after.</>, confirmLabel: 'Delete task', danger: true })
  if (!ok) return
  const removed = attempt(() => workspace.deleteTask(id))
  if (!removed) return
  after?.()
  toast('Task deleted', { action: { label: 'Undo', onClick: () => { workspace.restoreTask(removed); toast('Task restored') } } })
}

export function TaskDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const task = useDB(d => d.tasks.find(x => x.id === id), [id])
  const canEdit = useDB(() => core.can('tasks.write'))
  const projects = useDB(d => d.projects)
  const allTasks = useDB(d => d.tasks)
  const history = useDB(d => d.audit.filter(a => a.entity.id === id), [id])
  const blockers = useDB(d => task ? workspace.blockedBy(task, d) : [], [task])
  const [title, setTitle] = useState(task?.title ?? '')
  const [desc, setDesc] = useState(task?.description ?? '')
  const [sub, setSub] = useState('')
  const [comment, setComment] = useState('')
  const [depPick, setDepPick] = useState('')
  useEffect(() => { setTitle(task?.title ?? ''); setDesc(task?.description ?? '') }, [task?.id, task?.title, task?.description])
  useEffect(() => { if (task) core.trackRecent('task', task.id, task.title, `/operations?task=${task.id}`) }, [task?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const depOptions = useMemo(() => task ? allTasks.filter(x => x.id !== task.id && !task.dependsOn.includes(x.id) && !x.dependsOn.includes(task.id)) : [], [allTasks, task])

  if (!task) return <Drawer open onClose={onClose} title="Task not found"><Empty icon="checks" title="This task no longer exists" body="It may have been deleted. Undo is available for a few seconds after deleting." /></Drawer>

  const set = (recipe: (t: Task) => void, msg?: string) => commitTask(task.id, recipe, msg)
  const doneSubs = task.subtasks.filter(s => s.done).length
  const creator = core.userName(task.createdBy)
  const deps = task.dependsOn.map(d => allTasks.find(x => x.id === d)).filter((x): x is Task => !!x)

  return <Drawer open onClose={onClose} wide title={task.title || 'Untitled task'} sub={<span className="row gap8"><Status value={task.status} />{task.source === 'automation' && <Badge tone="info" plain>Created by an automation</Badge>}{task.source === 'template' && <Badge plain>From a template</Badge>}</span>}
    actions={<MoreMenu items={[
      { label: 'Copy link', icon: 'link', onClick: () => { navigator.clipboard?.writeText(location.href.split('#')[0] + `#/operations?task=${task.id}`); toast('Link copied') } },
      { label: 'Duplicate', icon: 'copy', perm: 'tasks.write', onClick: () => { const c = structuredClone(task); c.id = uid('tsk'); c.title = `${task.title} (copy)`; c.status = 'todo'; c.completedAt = undefined; c.comments = []; c.createdAt = new Date().toISOString(); c.createdBy = getDB().settings.currentUserId; attempt(() => workspace.saveTask(c), 'Task duplicated') } },
      { sep: true },
      { label: 'Delete task', icon: 'trash', danger: true, perm: 'tasks.write', onClick: () => removeTask(task.id, onClose) },
    ]} />}
    footer={<><span className="xs faint grow">Created by {creator} {relTime(task.createdAt)}{task.completedAt && ` · completed ${relTime(task.completedAt)}`}</span>
      {task.status !== 'done' ? <Btn variant="primary" icon="check" perm="tasks.write" onClick={() => changeStatus(task.id, 'done')}>Mark complete</Btn> : <Btn icon="undo" perm="tasks.write" onClick={() => changeStatus(task.id, 'todo')}>Reopen</Btn>}</>}>
    <div className="col gap16">
      {!canEdit && <Callout>Your role can view tasks but not change them (needs tasks.write).</Callout>}
      {blockers.length > 0 && task.status !== 'done' && <Callout tone="warn"><strong>Blocked by {blockers.length} open task{blockers.length > 1 ? 's' : ''}:</strong> {blockers.map(b => b.title).join(', ')}.</Callout>}

      <Field label="Title"><input className="input" value={title} disabled={!canEdit} onChange={e => setTitle(e.target.value)} onBlur={() => { if (title.trim() && title !== task.title) set(t => { t.title = title.trim() }, 'Title saved') }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} /></Field>

      <div className="form-grid">
        <Field label="Status"><select className="select" value={task.status} disabled={!canEdit} onChange={e => changeStatus(task.id, e.target.value as TaskStatus)}>{STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
        <Field label="Priority"><select className="select" value={task.priority} disabled={!canEdit} onChange={e => set(t => { t.priority = e.target.value as Priority })}>{PRIORITIES.map(p => <option key={p} value={p}>{cap(p)}</option>)}</select></Field>
        <Field label="Assignee"><div className="row"><UserAvatar id={task.assigneeId} /><div className="grow"><UserSelect className="select" value={task.assigneeId} onChange={v => canEdit && set(t => { t.assigneeId = v }, 'Assignee updated')} /></div></div></Field>
        <Field label="Due date" hint={task.dueDate ? <Due t={task} /> : undefined}><input type="date" className="input" disabled={!canEdit} value={task.dueDate ?? ''} onChange={e => set(t => { t.dueDate = e.target.value || undefined })} /></Field>
        <Field label="Division"><select className="select" value={task.division ?? ''} disabled={!canEdit} onChange={e => set(t => { t.division = (e.target.value || undefined) as DivisionId | undefined })}><option value="">None</option>{DIVISIONS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <Field label="Project"><select className="select" value={task.projectId ?? ''} disabled={!canEdit} onChange={e => set(t => { t.projectId = e.target.value || undefined })}><option value="">No project</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="Linked record" className="full">{task.related ? <div className="row"><Icon name="link" size={14} className="faint" /><RelatedLink r={task.related} withKind />{canEdit && <Btn size="xs" variant="ghost" className="end" onClick={() => set(t => { t.related = undefined }, 'Link removed')}>Unlink</Btn>}</div> : <span className="faint small">Not linked to a record. Tasks created from a contact, experience or email keep a link here.</span>}</Field>
        <Field label="Description" className="full"><textarea className="textarea" value={desc} disabled={!canEdit} placeholder="Add context, links or the definition of done" onChange={e => setDesc(e.target.value)} onBlur={() => { if (desc !== task.description) set(t => { t.description = desc }, 'Description saved') }} /></Field>
      </div>

      <section>
        <div className="section-title">Checklist <span className="faint xs">{doneSubs}/{task.subtasks.length}</span>{task.subtasks.length > 0 && <div style={{ width: 90 }} className="end"><div className="bar sm"><i style={{ width: `${task.subtasks.length ? doneSubs / task.subtasks.length * 100 : 0}%` }} /></div></div>}</div>
        <div className="checklist">
          {task.subtasks.map(s => <label key={s.id} className="row">
            <input type="checkbox" checked={s.done} disabled={!canEdit} onChange={() => set(t => { const x = t.subtasks.find(y => y.id === s.id); if (x) x.done = !x.done })} />
            <span className={s.done ? 'done grow' : 'grow'}>{s.title}</span>
            {canEdit && <Btn size="xs" variant="ghost" icon="x" title="Remove item" onClick={e => { e.preventDefault(); set(t => { t.subtasks = t.subtasks.filter(y => y.id !== s.id) }) }} />}
          </label>)}
        </div>
        {canEdit && <form className="row mt8" onSubmit={e => { e.preventDefault(); if (!sub.trim()) return; set(t => { t.subtasks.push({ id: uid('sub'), title: sub.trim(), done: false }) }); setSub('') }}>
          <input className="input sm" value={sub} onChange={e => setSub(e.target.value)} placeholder="Add a checklist item" aria-label="New checklist item" /><Btn size="sm" type="submit" icon="plus" disabled={!sub.trim()}>Add</Btn>
        </form>}
      </section>

      <section>
        <div className="section-title">Dependencies <span className="faint xs">{deps.length ? `${blockers.length} open` : 'None'}</span></div>
        {deps.length > 0 && <div className="panel"><div className="divide">{deps.map(dep => <div key={dep.id} className="list-row">
          <Status value={dep.status} /><a className="grow ellipsis ops-link" href={`#/operations?task=${dep.id}`}>{dep.title}</a><span className="xs faint hide-m"><Due t={dep} /></span>
          {canEdit && <Btn size="xs" variant="ghost" icon="x" title="Remove dependency" onClick={() => set(t => { t.dependsOn = t.dependsOn.filter(x => x !== dep.id) }, 'Dependency removed')} />}
        </div>)}</div></div>}
        {canEdit && <div className="row mt8">
          <select className="select sm" value={depPick} onChange={e => setDepPick(e.target.value)} aria-label="Pick a task this depends on"><option value="">This task waits for…</option>{depOptions.map(o => <option key={o.id} value={o.id}>{o.title}{o.status === 'done' ? ' (done)' : ''}</option>)}</select>
          <Btn size="sm" icon="plus" disabled={!depPick} onClick={() => { set(t => { t.dependsOn.push(depPick) }, 'Dependency added'); setDepPick('') }}>Add</Btn>
        </div>}
      </section>

      <section>
        <div className="section-title">Comments <span className="faint xs">{task.comments.length}</span></div>
        <div className="col gap12">
          {task.comments.map(c => <div key={c.id} className="row" style={{ alignItems: 'flex-start' }}><UserAvatar id={c.by} /><div className="grow"><div className="small"><span className="strong">{core.userName(c.by)}</span> <span className="faint xs" title={new Date(c.at).toLocaleString()}>{relTime(c.at)}</span></div><div className="prose" style={{ whiteSpace: 'pre-wrap' }}>{c.body}</div></div></div>)}
          {!task.comments.length && <span className="faint small">No comments yet.</span>}
          {canEdit && <div className="col gap4">
            <textarea className="textarea" value={comment} onChange={e => setComment(e.target.value)} placeholder="Write a comment for the team" style={{ minHeight: 60 }} />
            <div className="row"><span className="xs faint grow">Internal only. Comments are never sent to participants.</span><Btn size="sm" variant="primary" disabled={!comment.trim()} onClick={() => { set(t => { t.comments.push({ id: uid('cmt'), by: getDB().settings.currentUserId, at: new Date().toISOString(), body: comment.trim() }) }, 'Comment added'); setComment('') }}>Comment</Btn></div>
          </div>}
        </div>
      </section>

      <section>
        <div className="section-title">Activity</div>
        <Timeline empty="No changes recorded yet." items={[
          ...history.map(h => ({ at: h.at, label: <span><span className="strong">{core.userName(h.actorId)}</span> <span className="muted">{h.action === 'task.save' ? 'saved the task' : h.action.replace('.', ' ')}</span>{h.detail && (h.action === 'task.save' ? <> · <Status value={h.detail} /></> : <span className="faint"> · {h.detail}</span>)}</span> })),
          { at: task.createdAt, label: <span><span className="strong">{creator}</span> <span className="muted">created the task{task.source === 'template' ? ' from a template' : task.source === 'automation' ? ' through an automation' : ''}</span></span>, color: 'var(--olive)' },
        ]} />
        {task.dueDate && <div className="xs faint mt8">Due {fmtDate(task.dueDate, { weekday: true, year: true })}</div>}
      </section>
    </div>
  </Drawer>
}
