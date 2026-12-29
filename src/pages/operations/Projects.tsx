import { useMemo, useState } from 'react'
import type { Project } from '@/data/types'
import { Btn, Modal, Field, UserSelect, UserAvatar, DivTag, Status, Progress, Empty, Callout, attempt, confirm, toast, DataTable, type Column, Panel, KV, Badge } from '@/ui/kit'
import { ExperienceLink } from '@/ui/records'
import { useDB, getDB } from '@/data/db'
import { core, workspace } from '@/services'
import { setQuery } from '@/lib/router'
import { useScope, inScope } from '@/shell/division'
import { addDays, today, fmtDate, relTime, plural } from '@/lib/format'
import { offsetLabel, cap, isOverdue } from './shared'
import { TasksTab } from './Tasks'

interface Row { p: Project; total: number; done: number; overdue: number; next?: string }

export function ProjectsTab({ projectId, templateOpen }: { projectId?: string; templateOpen?: boolean }) {
  const { scope } = useScope()
  const [tplState, setTplOpen] = useState(false)
  const tplOpen = tplState || !!templateOpen
  const closeTpl = () => { setTplOpen(false); if (templateOpen) setQuery({ tplmodal: undefined }) }
  const rows = useDB(d => d.projects.filter(p => inScope(scope, p.division)).map<Row>(p => {
    const ts = d.tasks.filter(t => t.projectId === p.id)
    const next = ts.filter(t => t.status !== 'done' && t.dueDate).sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))[0]?.dueDate
    return { p, total: ts.length, done: ts.filter(t => t.status === 'done').length, overdue: ts.filter(isOverdue).length, next }
  }), [scope])
  if (projectId) return <>{<ProjectDetail id={projectId} />}{tplOpen && <TemplateModal onClose={closeTpl} />}</>
  const cols: Column<Row>[] = [
    { key: 'name', header: 'Project', sort: r => r.p.name, render: r => <div style={{ minWidth: 0 }}><div className="strong ellipsis">{r.p.name}</div><div className="xs faint ellipsis">{r.p.templateKey ? `From “${getDB().projectTemplates.find(t => t.key === r.p.templateKey)?.name ?? r.p.templateKey}”` : 'Custom project'}</div></div> },
    { key: 'div', header: 'Division', render: r => <DivTag id={r.p.division} short />, hideBelow: 900 },
    { key: 'exp', header: 'Linked experience', render: r => <span onClick={e => e.stopPropagation()}><ExperienceLink id={r.p.experienceId} /></span> },
    { key: 'progress', header: 'Progress', sort: r => r.total ? r.done / r.total : 0, width: 170, render: r => <div className="row"><div className="grow"><Progress value={r.done} max={r.total} /></div><span className="xs tnum faint">{r.done}/{r.total}</span></div> },
    { key: 'next', header: 'Next due', sort: r => r.next ?? '9', render: r => r.overdue ? <span style={{ color: 'var(--bad)' }} className="small">{r.overdue} overdue</span> : <span className="small">{r.next ? fmtDate(r.next) : <span className="faint">—</span>}</span> },
    { key: 'owner', header: 'Owner', render: r => <span className="row"><UserAvatar id={r.p.ownerId} /><span className="small hide-m">{core.userName(r.p.ownerId)}</span></span> },
    { key: 'status', header: 'Status', render: r => <Status value={r.p.status} /> },
  ]
  return <div>
    <div className="filters"><span className="small muted grow">Projects group the tasks behind a retreat, launch or season. Templates create the usual tasks with sensible due dates.</span><Btn variant="primary" icon="plus" perm="tasks.write" onClick={() => setTplOpen(true)}>New project from template</Btn></div>
    <DataTable rows={rows} columns={cols} rowKey={r => r.p.id} onRowClick={r => setQuery({ project: r.p.id })} initialSort={{ key: 'next', dir: 1 }}
      empty={<Empty icon="layers" title="No projects in this division" body="Start one from a template." action={<Btn size="sm" perm="tasks.write" onClick={() => setTplOpen(true)}>New project from template</Btn>} />}
      mobileCard={r => <><div className="strong">{r.p.name}</div><div className="kv"><DivTag id={r.p.division} short /><span>{r.done}/{r.total} done</span>{r.overdue > 0 && <span style={{ color: 'var(--bad)' }}>{r.overdue} overdue</span>}</div><div className="mt8"><Progress value={r.done} max={r.total} /></div></>} />
    {tplOpen && <TemplateModal onClose={closeTpl} />}
  </div>
}

function ProjectDetail({ id }: { id: string }) {
  const p = useDB(d => d.projects.find(x => x.id === id), [id])
  const tasks = useDB(d => d.tasks.filter(t => t.projectId === id), [id])
  const tpl = useDB(d => d.projectTemplates.find(t => t.key === p?.templateKey), [p?.templateKey])
  const canEdit = useDB(() => core.can('tasks.write'))
  if (!p) return <Empty icon="layers" title="Project not found" action={<Btn size="sm" onClick={() => setQuery({ project: undefined })}>Back to projects</Btn>} />
  const done = tasks.filter(t => t.status === 'done').length
  const markAllDone = async () => {
    const openTasks = tasks.filter(t => t.status !== 'done')
    if (!openTasks.length) return
    if (!await confirm({ title: 'Complete every open task?', body: `${plural(openTasks.length, 'open task')} in “${p.name}” will be marked done.`, confirmLabel: 'Complete all' })) return
    const before = openTasks.map(t => structuredClone(t))
    if (!core.can('tasks.write')) return
    for (const t of openTasks) { const c = structuredClone(t); c.status = 'done'; attempt(() => workspace.saveTask(c)) }
    toast(`${plural(openTasks.length, 'task')} completed`, { action: { label: 'Undo', onClick: () => before.forEach(b => attempt(() => workspace.saveTask(structuredClone(b)))) } })
  }
  return <div className="col gap16">
    <div className="row wrap gap12">
      <Btn size="sm" variant="ghost" icon="chevronLeft" onClick={() => setQuery({ project: undefined })}>All projects</Btn>
      <h2 style={{ fontSize: 16 }} className="grow">{p.name}</h2>
      <Btn size="sm" icon="plus" perm="tasks.write" onClick={() => setQuery({ new: '1', division: p.division, project: p.id })}>Add task</Btn>
      {canEdit && tasks.some(t => t.status !== 'done') && <Btn size="sm" icon="checks" onClick={markAllDone}>Complete all</Btn>}
    </div>
    <div className="grid g-main">
      <TasksTab projectId={p.id} />
      <div className="col gap16">
        <Panel title="Project">
          <KV items={[
            ['Division', <DivTag id={p.division} />],
            ['Owner', <span className="row"><UserAvatar id={p.ownerId} />{core.userName(p.ownerId)}</span>],
            ['Experience', <ExperienceLink id={p.experienceId} />],
            ['Template', tpl ? tpl.name : <span className="faint">Custom</span>],
            ['Created', relTime(p.createdAt)],
            ['Progress', <div className="col gap4"><span className="tnum small">{done} of {tasks.length} done</span><Progress value={done} max={tasks.length} /></div>],
          ]} />
        </Panel>
        {tpl && <Panel title="Template timeline" sub="Offsets from the anchor date">
          <div className="col gap4">{tpl.tasks.map((t, i) => <div key={i} className="row small"><span className="grow ellipsis">{t.title}</span><span className="faint xs tnum">{offsetLabel(t.offsetDays)}</span></div>)}</div>
        </Panel>}
      </div>
    </div>
  </div>
}

export function TemplateModal({ onClose }: { onClose: () => void }) {
  const templates = useDB(d => d.projectTemplates)
  const exps = useDB(d => d.experiences.filter(e => e.status === 'published' || e.status === 'draft').sort((a, b) => a.startDate.localeCompare(b.startDate)))
  const roles = useDB(d => d.roles)
  const users = useDB(d => d.users)
  const [key, setKey] = useState(templates[0]?.key ?? '')
  const tpl = templates.find(t => t.key === key)
  const [expId, setExpId] = useState('')
  const exp = exps.find(e => e.id === expId)
  const [name, setName] = useState('')
  const [anchor, setAnchor] = useState(addDays(today(), 60))
  const [owner, setOwner] = useState<string | undefined>(getDB().settings.currentUserId)
  const pickExp = (id: string) => { setExpId(id); const e = exps.find(x => x.id === id); if (e) { setAnchor(e.startDate); if (tpl && !name) setName(`${e.title}: ${tpl.name.toLowerCase()}`) } }
  const finalName = name.trim() || (tpl ? `${tpl.name}${exp ? ` · ${exp.title}` : ''}` : '')
  const preview = useMemo(() => tpl?.tasks.map(t => ({ ...t, due: addDays(anchor, t.offsetDays), who: users.find(u => u.roleId === t.role)?.name ?? core.userName(owner) })) ?? [], [tpl, anchor, users, owner])
  const past = preview.filter(t => t.due < today()).length
  const create = () => {
    if (!tpl || !owner) return
    const id = attempt(() => workspace.applyTemplate(tpl.key, { name: finalName, experienceId: expId || undefined, anchorDate: anchor, ownerId: owner }), `Project created with ${plural(tpl.tasks.length, 'task')}`)
    if (id) { onClose(); setQuery({ tab: 'projects', project: id, tplmodal: undefined }) }
  }
  return <Modal open onClose={onClose} size="wide" title="New project from template" sub="Creates the project and its tasks. Every task stays editable."
    footer={<><span className="small faint grow">{tpl ? `${plural(tpl.tasks.length, 'task')} will be created` : ''}</span><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="tasks.write" disabled={!tpl || !owner} onClick={create}>Create project</Btn></>}>
    <div className="col gap16">
      <div className="grid g3" style={{ gap: 8 }}>{templates.map(t => <button key={t.key} className="ops-tpl" aria-pressed={t.key === key} onClick={() => setKey(t.key)}>
        <div className="row"><span className="strong small grow">{t.name}</span></div>
        <div className="xs faint mt4">{t.description}</div>
        <div className="row mt8 xs"><DivTag id={t.division} short /><span className="faint end">{plural(t.tasks.length, 'task')}</span></div>
      </button>)}</div>
      <div className="form-grid">
        <Field label="Project name" className="full"><input className="input" value={name} onChange={e => setName(e.target.value)} placeholder={finalName || 'Project name'} /></Field>
        <Field label="Linked experience" hint="Optional. Tasks link back to it."><select className="select" value={expId} onChange={e => pickExp(e.target.value)}><option value="">Not linked</option>{exps.map(e => <option key={e.id} value={e.id}>{e.title} · {fmtDate(e.startDate)}</option>)}</select></Field>
        <Field label="Anchor date" hint={exp ? 'Defaults to the experience start date.' : 'Usually the event or launch date.'}><input type="date" className="input" value={anchor} onChange={e => e.target.value && setAnchor(e.target.value)} /></Field>
        <Field label="Owner"><UserSelect className="select" value={owner} allowEmpty={false} onChange={setOwner} /></Field>
      </div>
      {tpl && <div>
        <div className="section-title">Tasks in this template <span className="faint xs">assigned by role</span></div>
        <div className="panel"><div className="divide">{preview.map((t, i) => <div key={i} className="list-row small">
          <span className="grow ellipsis">{t.title}</span>
          {t.priority === 'high' && <Badge tone="warn">High</Badge>}
          <span className="faint xs hide-m" style={{ width: 150 }}>{roles.find(r => r.id === t.role)?.name ?? cap(t.role)}</span>
          <span className="xs faint tnum hide-m" style={{ width: 120, textAlign: 'right' }}>{offsetLabel(t.offsetDays)}</span>
          <span className="tnum" style={{ width: 90, textAlign: 'right', color: t.due < today() ? 'var(--bad)' : undefined }}>{fmtDate(t.due)}</span>
        </div>)}</div></div>
        {past > 0 && <div className="mt8"><Callout tone="warn">{plural(past, 'task')} would already be overdue with this anchor date. Pick a later date or adjust due dates after creating.</Callout></div>}
        <div className="xs faint mt8">High-priority tasks wait for the task before them, so the order is respected. Each task is assigned to the first team member with that role, or to the owner.</div>
      </div>}
    </div>
  </Modal>
}
