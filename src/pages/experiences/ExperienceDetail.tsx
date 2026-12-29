// The retreat command centre: one experience with every operational view in tabs (?tab= deep-links).
import { useEffect, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { Experience } from '@/data/types'
import { useDB } from '@/data/db'
import { core, experiences } from '@/services'
import { PageHeader, Btn, Tabs, Status, Verified, DivTag, UserAvatar, MoreMenu, Empty, type MenuItem } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { setQuery } from '@/lib/router'
import { NewTask } from '@/shell/QuickCreate'
import { XPStyles, TYPE_LABEL, tzLabel, daysUntil, isIntl, EditDetailsModal, duplicate, cancelExperience, previewPublic, setStatus, ExpDates, projectFor } from './shared'
import { OverviewTab } from './tabs/Overview'
import { ApplicationsTab } from './tabs/Applications'
import { ParticipantsTab } from './tabs/Participants'
import { PaymentsTab } from './tabs/Payments'
import { ItineraryTab } from './tabs/Itinerary'
import { AccommodationTab } from './tabs/Accommodation'
import { TransportationTab } from './tabs/Transportation'
import { DocumentsTab } from './tabs/Documents'
import { CommunicationsTab } from './tabs/Communications'
import { TasksTab } from './tabs/Tasks'
import { BudgetTab } from './tabs/Budget'
import { ReportingTab } from './tabs/Reporting'
import { RegistrationsTab } from './tabs/Registrations'
import { CheckInTab } from './tabs/CheckIn'

type TabId = 'overview' | 'applications' | 'participants' | 'payments' | 'itinerary' | 'accommodation' | 'transportation' | 'documents' | 'communications' | 'tasks' | 'budget' | 'reporting' | 'registrations' | 'checkin'
const RETREAT_TABS: TabId[] = ['overview', 'applications', 'participants', 'payments', 'itinerary', 'accommodation', 'transportation', 'documents', 'communications', 'tasks', 'budget', 'reporting']
const EVENT_TABS: TabId[] = ['overview', 'registrations', 'checkin', 'communications', 'tasks', 'reporting']
const LABEL: Record<TabId, string> = { overview: 'Overview', applications: 'Applications', participants: 'Participants', payments: 'Payments', itinerary: 'Itinerary', accommodation: 'Accommodation', transportation: 'Transportation', documents: 'Documents', communications: 'Communications', tasks: 'Tasks', budget: 'Budget', reporting: 'Reporting', registrations: 'Registrations', checkin: 'Check-in' }

export default function ExperienceDetail({ params, query }: PageProps) {
  const id = params[0]
  const e = useDB(d => d.experiences.find(x => x.id === id), [id])
  useEffect(() => { if (e) core.trackRecent('experience', e.id, e.title, `/experiences/${e.id}`) }, [e?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!e) return <><PageHeader title="Experience not found" crumbs={[{ label: 'Experiences', to: '/experiences' }, { label: 'Not found' }]} />
    <div className="panel"><Empty icon="compass" title="This experience doesn't exist" body="It may have been removed when the demo was reset." action={<Btn to="/experiences">Back to experiences</Btn>} /></div></>
  return <Detail e={e} tabParam={query.get('tab') ?? params[1] ?? ''} />
}

function Detail({ e, tabParam }: { e: Experience; tabParam: string }) {
  const isEvent = e.type === 'event'
  const list = isEvent ? EVENT_TABS : RETREAT_TABS
  const tab: TabId = (list as string[]).includes(tabParam) ? tabParam as TabId : 'overview'
  const [editing, setEditing] = useState(false)
  const [newTask, setNewTask] = useState(false)
  const counts = useDB(d => {
    const fill = experiences.fill(e, d)
    return {
      applications: d.applications.filter(a => a.experienceId === e.id && ['new', 'under-review', 'info-requested'].includes(a.status)).length,
      participants: d.participants.filter(p => p.experienceId === e.id && p.status !== 'cancelled').length,
      tasks: d.tasks.filter(t => t.related?.type === 'experience' && t.related.id === e.id && t.status !== 'done').length,
      registrations: fill.taken + fill.waitlist,
      documents: d.documents.filter(x => x.experienceId === e.id).length,
      lead: d.users.find(u => u.id === e.leadId)?.name ?? 'Unassigned',
    }
  }, [e.id])
  const phase = experiences.phase(e)
  const tabs = list.map(t => ({ id: t, label: LABEL[t], count: t === 'applications' ? counts.applications : t === 'participants' ? counts.participants : t === 'tasks' ? counts.tasks : t === 'registrations' ? counts.registrations : t === 'documents' ? counts.documents : undefined }))

  const menu: MenuItem[] = [
    { label: 'Preview public page', icon: 'ext', onClick: () => previewPublic(e) },
    { label: 'Duplicate', icon: 'copy', perm: 'experiences.write', onClick: () => duplicate(e) },
    { sep: true },
    ...(e.status === 'published' && phase === 'completed' ? [{ label: 'Mark as completed', icon: 'checkCircle', perm: 'experiences.write' as const, onClick: () => setStatus(e, 'completed') }] : []),
    ...(e.status === 'cancelled' || e.status === 'archived' ? [{ label: 'Restore to draft', icon: 'undo', perm: 'experiences.write' as const, onClick: () => setStatus(e, 'draft') }] : []),
    ...(e.status !== 'archived' && e.status !== 'cancelled' ? [{ label: 'Archive', icon: 'folder', perm: 'experiences.write' as const, onClick: () => setStatus(e, 'archived') }] : []),
    { label: 'Cancel experience', icon: 'x', danger: true, perm: 'experiences.write', disabled: e.status === 'cancelled' || phase === 'completed', onClick: () => cancelExperience(e) },
  ]
  const primary = e.status === 'draft'
    ? <Btn variant="primary" icon="globe" perm="experiences.publish" onClick={() => setStatus(e, 'published')}>Publish</Btn>
    : e.status === 'published' && phase !== 'completed'
      ? <Btn icon="eye" perm="experiences.publish" onClick={() => setStatus(e, 'draft')} title="Hide from listings and return to draft">Unpublish</Btn>
      : null

  return <>
    <XPStyles />
    <PageHeader title={e.title}
      crumbs={[{ label: 'Experiences', to: '/experiences' }, { label: isEvent ? 'Events' : TYPE_LABEL[e.type] === 'Academy' ? 'Academy' : 'Retreats', to: `/experiences?type=${e.type}` }, { label: e.title }]}
      sub={<>{e.category} · {e.destination}</>}
      meta={<div className="xp-h-meta">
        <Status value={e.status} label={e.status === 'published' && phase === 'in-progress' ? 'Published · in progress' : undefined} />
        <Verified v={e.verification} />
        <span><Icon name="calendar" /><ExpDates e={e} /> <span className="faint">· {daysUntil(e)}</span></span>
        <span title="Local time zone for this experience"><Icon name="clock" />{tzLabel(e.timezone, e.startDate)}{isIntl(e) && <span className="faint"> · local time</span>}</span>
        <span><DivTag id={e.division} /></span>
        <span><UserAvatar id={e.leadId} />Lead: {counts.lead}</span>
        {e.publicStatusLabel && <span className="faint">Public label: {e.publicStatusLabel}</span>}
      </div>}
      actions={<>
        <Btn icon="ext" variant="ghost" onClick={() => previewPublic(e)} className="hide-m">Preview public page</Btn>
        <Btn icon="plus" perm="tasks.write" onClick={() => setNewTask(true)}>New task</Btn>
        <Btn icon="edit" perm="experiences.write" onClick={() => setEditing(true)}>Edit details</Btn>
        {primary}
        <MoreMenu items={menu} />
      </>} />

    {e.status === 'cancelled' && <div className="callout bad mb16"><Icon name="warn" /><div className="grow">This experience is cancelled. Registrations were released and any cancellation emails are previews only. Restore it to draft from the menu if this was a mistake.</div></div>}

    <Tabs tabs={tabs} value={tab} onChange={v => setQuery({ tab: v === 'overview' ? undefined : v })} />

    <div key={tab}>
      {tab === 'overview' && <OverviewTab e={e} />}
      {tab === 'applications' && <ApplicationsTab e={e} />}
      {tab === 'participants' && <ParticipantsTab e={e} />}
      {tab === 'payments' && <PaymentsTab e={e} />}
      {tab === 'itinerary' && <ItineraryTab e={e} />}
      {tab === 'accommodation' && <AccommodationTab e={e} />}
      {tab === 'transportation' && <TransportationTab e={e} />}
      {tab === 'documents' && <DocumentsTab e={e} />}
      {tab === 'communications' && <CommunicationsTab e={e} />}
      {tab === 'tasks' && <TasksTab e={e} />}
      {tab === 'budget' && <BudgetTab e={e} />}
      {tab === 'reporting' && <ReportingTab e={e} />}
      {tab === 'registrations' && <RegistrationsTab e={e} />}
      {tab === 'checkin' && <CheckInTab e={e} />}
    </div>

    {editing && <EditDetailsModal e={e} onClose={() => setEditing(false)} />}
    {newTask && <NewTask onClose={() => setNewTask(false)} defaults={{ related: { type: 'experience', id: e.id }, division: e.division, projectId: projectFor(e.id) }} />}
  </>
}
