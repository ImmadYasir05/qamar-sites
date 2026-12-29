// Operations: internal task management, projects from templates and the document library.
import { useMemo } from 'react'
import type { PageProps } from '@/shell/routes'
import type { DivisionId } from '@/data/types'
import { PageHeader, Tabs, Btn, Stat } from '@/ui/kit'
import { NewTask } from '@/shell/QuickCreate'
import { useDB } from '@/data/db'
import { setQuery } from '@/lib/router'
import { useScope, inScope } from '@/shell/division'
import { today, addDays } from '@/lib/format'
import { TasksTab } from './Tasks'
import { ProjectsTab } from './Projects'
import { DocumentsTab } from './Documents'
import { TaskDrawer } from './TaskDrawer'
import { OPS_CSS, isOverdue } from './shared'

type Tab = 'tasks' | 'projects' | 'documents'

export default function Operations({ query }: PageProps) {
  const tab = (['tasks', 'projects', 'documents'].includes(query.get('tab') ?? '') ? query.get('tab') : 'tasks') as Tab
  const taskId = query.get('task')
  const projectId = query.get('project') ?? undefined
  const docId = query.get('doc') ?? undefined
  const isNew = query.get('new') === '1'
  const { scope } = useScope()
  const me = useDB(d => d.settings.currentUserId)
  const tasks = useDB(d => d.tasks.filter(t => inScope(scope, t.division)), [scope])
  const counts = useDB(d => ({ projects: d.projects.filter(p => p.status === 'active' && inScope(scope, p.division)).length, documents: d.documents.filter(x => !x.division || inScope(scope, x.division)).length }), [scope])
  const stats = useMemo(() => {
    const open = tasks.filter(t => t.status !== 'done')
    return { open: open.length, mine: open.filter(t => t.assigneeId === me).length, overdue: tasks.filter(isOverdue).length, week: open.filter(t => t.dueDate && t.dueDate >= today() && t.dueDate <= addDays(today(), 7)).length, blocked: open.filter(t => t.status === 'blocked').length }
  }, [tasks, me])
  const defaults = useMemo(() => {
    const division = (query.get('division') || (scope !== 'all' ? scope : undefined)) as DivisionId | undefined
    return { ...(division ? { division } : {}), ...(projectId && isNew ? { projectId } : {}) }
  }, [query, scope, projectId, isNew])

  const go = (t: Tab) => setQuery({ tab: t === 'tasks' ? undefined : t, project: undefined, doc: undefined, task: undefined })
  return <>
    <style>{OPS_CSS}</style>
    <PageHeader title="Operations" crumbs={[{ label: 'Workspace' }, { label: 'Operations' }]}
      sub="Internal tasks, projects and the shared document library."
      actions={<>
        {tab === 'projects' && !projectId && <Btn icon="layers" onClick={() => setQuery({ tplmodal: '1' })} perm="tasks.write" className="hide-m">From template</Btn>}
        <Btn variant="primary" icon="plus" perm="tasks.write" onClick={() => setQuery({ new: '1' })}>New task</Btn>
      </>} />
    {tab === 'tasks' && <div className="stats mb16">
      <Stat label="Open tasks" value={stats.open} />
      <Stat label="Assigned to you" value={stats.mine} />
      <Stat label="Due in 7 days" value={stats.week} />
      <Stat label="Overdue" value={<span style={{ color: stats.overdue ? 'var(--bad)' : undefined }}>{stats.overdue}</span>} />
      <Stat label="Blocked" value={stats.blocked} />
    </div>}
    <Tabs<Tab> value={tab} onChange={go} tabs={[{ id: 'tasks', label: 'Tasks', count: stats.open }, { id: 'projects', label: 'Projects', count: counts.projects }, { id: 'documents', label: 'Documents', count: counts.documents }]} />
    {tab === 'tasks' && <TasksTab />}
    {tab === 'projects' && <ProjectsTab projectId={projectId} templateOpen={query.get('tplmodal') === '1'} />}
    {tab === 'documents' && <DocumentsTab docId={docId} />}
    {taskId && <TaskDrawer key={taskId} id={taskId} onClose={() => setQuery({ task: undefined })} />}
    {isNew && <NewTask defaults={defaults} onClose={() => setQuery({ new: undefined, division: undefined, ...(tab === 'projects' ? {} : { project: undefined }) })} />}
  </>
}
