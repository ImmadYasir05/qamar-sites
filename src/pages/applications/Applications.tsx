import { useMemo, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { Application, ApplicationKind, ApplicationStatus, DivisionId, PartialSubmission } from '@/data/types'
import { useDB } from '@/data/db'
import { applications, core } from '@/services'
import { useScope, inScope } from '@/shell/division'
import { setQuery } from '@/lib/router'
import { NewTask } from '@/shell/QuickCreate'
import { PageHeader, Btn, Badge, Status, Seg, Tabs, SearchInput, Kanban, DataTable, Drawer, Modal, Field, Callout, Empty, Stat, Menu, UserAvatar, DivTag, DivDot, When, Progress, attempt, confirm, toast, useLocalState, A, type Column } from '@/ui/kit'
import { ContactLink } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { fullName, fmtDate, today, addDays, plural } from '@/lib/format'
import { STATUS_LABEL, STATUS_ORDER, KIND_LABEL, STATUS_TONE, SOURCE_LABEL, isDecision, changeStatus, followUpState, FollowUpTag, RequestInfoModal, PipelineSettings, Answers, History, InternalNotes, ExperienceCapacity, ReviewerFollowUp, DecisionButtons, SafeAnswer, useApp } from './shared'

const ANSWER_LABELS: Record<string, string> = { firstName: 'First name', lastName: 'Last name', email: 'Email', phone: 'Phone', city: 'City', region: 'Region', experience: 'Experience', travelled: 'Travelled before', why: 'Why this experience', hope: 'Hopes', heard: 'Heard about us', goals: 'Goals', days: 'Days per week', level: 'Experience level', interest: 'Interest' }
function answerLabel(k: string) { return ANSWER_LABELS[k] ?? (k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase()).toLowerCase().replace(/^./, c => c.toUpperCase())) }


const FILTER_KEYS = ['kind', 'experience', 'status', 'reviewer', 'division', 'q', 'followup'] as const
type FilterKey = typeof FILTER_KEYS[number]
type LocalView = { id: string; name: string; query: Record<string, string> }
const DIVISIONS: { id: DivisionId; name: string }[] = [{ id: 'soul', name: 'Sahra & Soul' }, { id: 'strength', name: 'Sahra & Strength' }, { id: 'strikers', name: 'Soul Strikers FC' }, { id: 'academy', name: 'Sahra Academy' }]

export default function Applications({ query }: PageProps) {
  const { scope } = useScope()
  const tab = query.get('tab') === 'partials' ? 'partials' : 'applications'
  const f = Object.fromEntries(FILTER_KEYS.map(k => [k, query.get(k) ?? ''])) as Record<FilterKey, string>
  // The sidebar division scope is the default; ?division=all overrides it for this page.
  const division = (f.division === 'all' ? '' : f.division || (scope !== 'all' ? scope : '')) as DivisionId | ''
  const [view, setView] = useLocalState<'board' | 'table'>('applications.view', 'board')
  const [selected, setSelected] = useState<string[]>([])
  const [pipeline, setPipeline] = useState(false)
  const [saving, setSaving] = useState(false)
  const [localViews, setLocalViews] = useLocalState<LocalView[]>('applications.savedViews', [])
  const openId = query.get('open') ?? undefined

  const data = useDB(d => ({ apps: d.applications, contacts: d.contacts, exps: d.experiences, users: d.users, savedViews: d.savedViews.filter(v => v.module === 'applications'), partialCount: d.partials.filter(p => p.status === 'in-progress' || p.status === 'abandoned').length }))
  const contactOf = useMemo(() => new Map(data.contacts.map(c => [c.id, c])), [data.contacts])
  const expOf = useMemo(() => new Map(data.exps.map(e => [e.id, e])), [data.exps])

  const rows = data.apps.filter(a => {
    if (f.kind && a.kind !== f.kind) return false
    if (f.experience && a.experienceId !== f.experience) return false
    if (f.status && a.status !== f.status) return false
    if (f.reviewer && (f.reviewer === 'none' ? !!a.reviewerId : a.reviewerId !== f.reviewer)) return false
    if (division && !inScope(division, a.division)) return false
    if (f.followup) { const s = followUpState(a); if (f.followup === 'overdue' ? s !== 'overdue' : !(s === 'overdue' || s === 'soon')) return false }
    const q = f.q.trim().toLowerCase()
    if (q) { const c = contactOf.get(a.contactId); const hay = `${a.ref} ${fullName(c)} ${c?.email ?? ''} ${expOf.get(a.experienceId ?? '')?.title ?? ''} ${a.answers.map(x => x.a).join(' ')}`.toLowerCase(); if (!hay.includes(q)) return false }
    return true
  }).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))

  const expsWithApps = data.exps.filter(e => data.apps.some(a => a.experienceId === e.id))
  const activeFilters = FILTER_KEYS.filter(k => f[k])
  const set = (patch: Partial<Record<FilterKey, string>>) => setQuery(patch)
  const applyView = (q: Record<string, string>) => setQuery({ ...Object.fromEntries(FILTER_KEYS.map(k => [k, undefined])), ...q })
  const isActiveView = (q: Record<string, string>) => FILTER_KEYS.every(k => (q[k] ?? '') === f[k])

  const scoped = data.apps.filter(a => !division || a.division === division)
  const counts = { review: scoped.filter(a => a.status === 'new' || a.status === 'under-review').length, info: scoped.filter(a => a.status === 'info-requested').length, overdue: scoped.filter(a => followUpState(a) === 'overdue').length, week: scoped.filter(a => { const s = followUpState(a); return s === 'overdue' || s === 'soon' }).length }

  return <>
    <PageHeader title="Applications" crumbs={[{ label: 'Command', to: '/overview' }, { label: 'Applications' }]} sub="Retreat, training, football, academy and general applications in one review pipeline. Decisions are always made by a person."
      actions={<>
        <Btn size="sm" variant="ghost" icon="layers" onClick={() => setPipeline(true)}>Pipeline settings</Btn>
        {tab === 'applications' && <Seg label="View" value={view} onChange={v => { setView(v); setSelected([]) }} options={[{ id: 'board', label: 'Board', icon: 'board' }, { id: 'table', label: 'Table', icon: 'list' }]} />}
      </>} />

    <Tabs value={tab} onChange={v => setQuery({ tab: v === 'partials' ? 'partials' : undefined, open: undefined })} tabs={[{ id: 'applications', label: 'Applications', count: rows.length }, { id: 'partials', label: 'Partial submissions', count: data.partialCount }]} />

    {tab === 'partials' ? <Partials division={division} /> : <>
      <div className="stats mb16">
        <Stat label="Waiting for review" value={counts.review} hint="New or under review" onClick={() => applyView({ status: 'under-review' })} />
        <Stat label="Info requested" value={counts.info} hint="Waiting on the applicant" onClick={() => applyView({ status: 'info-requested' })} />
        <Stat label="Follow-ups overdue" value={counts.overdue} hint={counts.overdue ? 'Needs a nudge today' : 'All on track'} onClick={() => applyView({ followup: 'overdue' })} />
        <Stat label="Follow-ups this week" value={counts.week} hint="Including overdue" onClick={() => applyView({ followup: 'week' })} />
      </div>

      <div className="filters">
        <SearchInput value={f.q} onChange={v => set({ q: v })} placeholder="Search name, ref or answers" className="grow" />
        <select className="select sm" style={{ width: 'auto' }} value={f.kind} onChange={e => set({ kind: e.target.value })} aria-label="Kind"><option value="">All kinds</option>{(Object.keys(KIND_LABEL) as ApplicationKind[]).map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select>
        <select className="select sm" style={{ width: 'auto', maxWidth: 230 }} value={f.experience} onChange={e => set({ experience: e.target.value })} aria-label="Experience"><option value="">All experiences</option>{expsWithApps.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</select>
        <select className="select sm" style={{ width: 'auto' }} value={f.status} onChange={e => set({ status: e.target.value })} aria-label="Status"><option value="">All statuses</option>{STATUS_ORDER.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
        <select className="select sm" style={{ width: 'auto' }} value={f.reviewer} onChange={e => set({ reviewer: e.target.value })} aria-label="Reviewer"><option value="">Any reviewer</option><option value="none">Unassigned</option>{data.users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
        <select className="select sm" style={{ width: 'auto' }} value={division} onChange={e => set({ division: e.target.value || (scope !== 'all' ? 'all' : '') })} aria-label="Division"><option value="">All divisions</option>{DIVISIONS.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <select className="select sm" style={{ width: 'auto' }} value={f.followup} onChange={e => set({ followup: e.target.value })} aria-label="Follow-up due"><option value="">Any follow-up</option><option value="overdue">Follow-up overdue</option><option value="week">Due this week</option></select>
        {activeFilters.length > 0 && <Btn size="sm" variant="ghost" icon="x" onClick={() => applyView({})}>Clear</Btn>}
      </div>

      <div className="row wrap gap8 mb12">
        <span className="xs faint">Saved views</span>
        {data.savedViews.map(v => <button key={v.id} className="chip" style={{ cursor: 'pointer' }} aria-pressed={isActiveView(v.query)} onClick={() => applyView(v.query)} title={v.shared ? 'Shared with the team' : 'Personal view'}>{v.name}</button>)}
        {localViews.map(v => <span key={v.id} className="chip" aria-pressed={isActiveView(v.query)}><button style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer', color: 'inherit', font: 'inherit' }} onClick={() => applyView(v.query)}>{v.name}</button><button className="x" title="Remove view" aria-label={`Remove view ${v.name}`} onClick={() => { setLocalViews(localViews.filter(x => x.id !== v.id)); toast('View removed') }}>×</button></span>)}
        <Btn size="xs" variant="ghost" icon="plus" disabled={!activeFilters.length} title={activeFilters.length ? 'Save the current filters' : 'Set a filter first'} onClick={() => setSaving(true)}>Save view</Btn>
      </div>

      {view === 'board'
        ? (rows.length ? <Kanban lanes={STATUS_ORDER.filter(s => !f.status || s === f.status).map(s => ({ id: s, label: STATUS_LABEL[s], tone: STATUS_TONE[s] }))} items={rows} laneOf={a => a.status} keyOf={a => a.id} onMove={(a, lane) => { void changeStatus(a.id, lane as ApplicationStatus) }} onOpen={a => setQuery({ open: a.id })}
            render={a => { const c = contactOf.get(a.contactId); const e = a.experienceId ? expOf.get(a.experienceId) : undefined; return <>
              <div className="row gap8"><DivDot id={a.division} /><span className="t grow ellipsis">{fullName(c)}</span>{a.priority === 'high' && <Badge tone="warn" plain>High</Badge>}</div>
              <div className="xs muted ellipsis mt4">{e?.title ?? KIND_LABEL[a.kind]}</div>
              <div className="m"><span className="tnum">{a.ref}</span><span><When iso={a.submittedAt} /></span>{a.reviewerId && <span className="end"><UserAvatar id={a.reviewerId} /></span>}</div>
              {followUpState(a) && <div className="mt8"><FollowUpTag a={a} /></div>}
            </> }} />
          : <div className="panel"><Empty icon="search" title="No applications match" body="Try another saved view or clear the filters." action={<Btn size="sm" onClick={() => applyView({})}>Clear filters</Btn>} /></div>)
        : <AppTable rows={rows} selected={selected} onSelect={setSelected} onOpen={id => setQuery({ open: id })} />}
      {view === 'board' && rows.length > 0 && <div className="xs faint mt8">Drag a card to change its stage. Accept, waitlist and decline always ask for confirmation and need the reviewer permission.</div>}
    </>}

    {openId && <AppDrawer id={openId} onClose={() => setQuery({ open: undefined })} />}
    {pipeline && <PipelineSettings onClose={() => setPipeline(false)} />}
    {saving && <SaveView onClose={() => setSaving(false)} onSave={name => { setLocalViews([...localViews, { id: `lv_${Date.now()}`, name, query: Object.fromEntries(activeFilters.map(k => [k, f[k]])) }]); toast(`Saved view "${name}"`); setSaving(false) }} />}
  </>
}

function SaveView({ onClose, onSave }: { onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = useState('')
  return <Modal open onClose={onClose} title="Save view" sub="Saves the current filters as a quick view for you in this browser." footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" disabled={!name.trim()} onClick={() => onSave(name.trim())}>Save view</Btn></>}>
    <Field label="Name"><input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Bangladesh follow-ups this week" data-autofocus onKeyDown={e => { if (e.key === 'Enter' && name.trim()) onSave(name.trim()) }} /></Field>
    <div className="xs faint mt8">Shared team views are managed in production.</div>
  </Modal>
}

// ------------------------------------------------------------ Table view with bulk actions
type BulkResult = { title: string; ok: number; errors: string[] }
function AppTable({ rows, selected, onSelect, onOpen }: { rows: Application[]; selected: string[]; onSelect: (ids: string[]) => void; onOpen: (id: string) => void }) {
  const lookup = useDB(d => ({ contacts: new Map(d.contacts.map(c => [c.id, c])), exps: new Map(d.experiences.map(e => [e.id, e])), users: d.users }))
  const [results, setResults] = useState<BulkResult | null>(null)
  const [bulkInfo, setBulkInfo] = useState<string[] | null>(null)
  const canDecide = useDB(() => core.can('applications.decide'))

  const run = async (ids: string[], to: ApplicationStatus) => {
    if (isDecision(to) && !canDecide) { toast('Only the founder or an authorised reviewer can waitlist or decline.', { tone: 'bad' }); return }
    const names = ids.map(id => fullName(lookup.contacts.get(rows.find(r => r.id === id)?.contactId ?? '')))
    const ok = await confirm({ title: `${STATUS_LABEL[to]}: ${plural(ids.length, 'application')}?`, danger: to === 'declined', confirmLabel: STATUS_LABEL[to], body: <><p>{isDecision(to) ? 'This is a decision. ' : ''}Each application moves to <strong>{STATUS_LABEL[to]}</strong> and the change is recorded in its history.{to === 'declined' ? ' Decline messages are prepared as previews only.' : ''} Accepted applicants who are moved lose their place.</p><p className="mt8 small">{names.slice(0, 6).join(', ')}{names.length > 6 ? ` and ${names.length - 6} more` : ''}</p></> })
    if (!ok) return
    const errors = applications.bulkStatus(ids, to)
    setResults({ title: `Moved to ${STATUS_LABEL[to]}`, ok: ids.length - errors.length, errors })
    onSelect([])
  }
  const assign = (ids: string[], userId: string) => {
    const errors: string[] = []
    for (const id of ids) { try { applications.assignReviewer(id, userId) } catch (e) { errors.push((e as Error).message) } }
    setResults({ title: `Reviewer: ${lookup.users.find(u => u.id === userId)?.name}`, ok: ids.length - errors.length, errors: [...new Set(errors)] })
    onSelect([])
  }
  const expTitle = (a: Application) => lookup.exps.get(a.experienceId ?? '')?.title ?? KIND_LABEL[a.kind]

  const cols: Column<Application>[] = [
    { key: 'name', header: 'Applicant', sort: a => fullName(lookup.contacts.get(a.contactId)), render: a => { const c = lookup.contacts.get(a.contactId); return <div style={{ minWidth: 0 }}><div className="strong ellipsis">{fullName(c)}</div><div className="xs faint ellipsis">{c?.email}</div></div> } },
    { key: 'ref', header: 'Ref', sort: a => a.ref, render: a => <span className="tnum small muted">{a.ref}</span>, width: 90 },
    { key: 'kind', header: 'Applying for', sort: expTitle, render: a => <div style={{ minWidth: 0, maxWidth: 260 }}><div className="ellipsis small">{expTitle(a)}</div><div className="xs faint">{KIND_LABEL[a.kind]}</div></div> },
    { key: 'div', header: 'Division', render: a => <DivTag id={a.division} short /> },
    { key: 'status', header: 'Status', sort: a => STATUS_ORDER.indexOf(a.status), render: a => <Status value={a.status} label={STATUS_LABEL[a.status]} /> },
    { key: 'reviewer', header: 'Reviewer', sort: a => a.reviewerId ?? '', render: a => a.reviewerId ? <span className="row gap8"><UserAvatar id={a.reviewerId} /><span className="small ellipsis">{lookup.users.find(u => u.id === a.reviewerId)?.name.split(' ')[0]}</span></span> : <span className="faint small">Unassigned</span> },
    { key: 'follow', header: 'Follow-up', sort: a => a.followUpDue ?? '9999', render: a => a.followUpDue ? <span className="small" style={{ color: followUpState(a) === 'overdue' ? 'var(--bad)' : 'var(--text-2)' }}>{fmtDate(a.followUpDue)}</span> : <span className="faint">—</span> },
    { key: 'sub', header: 'Submitted', sort: a => a.submittedAt, render: a => <span className="small muted"><When iso={a.submittedAt} /></span> },
  ]
  return <>
    <DataTable rows={rows} columns={cols} rowKey={a => a.id} onRowClick={a => onOpen(a.id)} selectable selected={selected} onSelect={onSelect} initialSort={{ key: 'sub', dir: -1 }}
      footerNote={<>{plural(rows.length, 'application')} · Accepting is done one application at a time, from its page.</>}
      mobileCard={a => { const c = lookup.contacts.get(a.contactId); return <><div className="row"><span className="strong grow ellipsis">{fullName(c)}</span><Status value={a.status} label={STATUS_LABEL[a.status]} /></div><div className="kv"><span>{a.ref}</span><span>{expTitle(a)}</span>{a.followUpDue && <span>Follow up {fmtDate(a.followUpDue)}</span>}</div></> }}
      bulk={ids => <>
        <Menu items={[{ header: 'Assign reviewer' }, ...lookup.users.map(u => ({ label: u.name, onClick: () => assign(ids, u.id), perm: 'applications.write' as const }))]} trigger={p => <Btn size="xs" icon="user" perm="applications.write" {...p}>Assign reviewer</Btn>} />
        <Btn size="xs" perm="applications.write" onClick={() => void run(ids, 'under-review')}>Move to under review</Btn>
        <Btn size="xs" icon="mail" perm="applications.write" onClick={() => setBulkInfo(ids)}>Request info</Btn>
        <Btn size="xs" perm="applications.decide" onClick={() => void run(ids, 'waitlisted')}>Waitlist</Btn>
        <Btn size="xs" variant="danger" perm="applications.decide" onClick={() => void run(ids, 'declined')}>Decline</Btn>
      </>} />
    {bulkInfo && <BulkInfo ids={bulkInfo} onClose={() => setBulkInfo(null)} onDone={r => { setResults(r); onSelect([]) }} />}
    {results && <Modal open onClose={() => setResults(null)} title={results.title} footer={<Btn variant="primary" onClick={() => setResults(null)}>Done</Btn>}>
      <div className="col gap12">
        <div className="row gap8"><Icon name="checkCircle" /><span><strong>{plural(results.ok, 'application')}</strong> updated.</span></div>
        {results.errors.length > 0 && <Callout tone="warn"><strong>{plural(results.errors.length, 'application')} could not be changed:</strong><ul style={{ margin: '6px 0 0 16px' }}>{results.errors.map((e, i) => <li key={i}>{e}</li>)}</ul></Callout>}
        <div className="xs faint">Every change is in the audit log. No emails were sent.</div>
      </div>
    </Modal>}
  </>
}
function BulkInfo({ ids, onClose, onDone }: { ids: string[]; onClose: () => void; onDone: (r: BulkResult) => void }) {
  const [msg, setMsg] = useState('Thank you for applying. Before we decide, could you confirm you can join for the full dates?')
  const go = () => {
    const errors: string[] = []
    for (const id of ids) { try { applications.setStatus(id, 'info-requested', `Requested: ${msg.trim()}`) } catch (e) { errors.push((e as Error).message) } }
    onDone({ title: 'Information requested', ok: ids.length - errors.length, errors }); onClose()
  }
  return <Modal open onClose={onClose} title={`Request information from ${plural(ids.length, 'applicant')}`} footer={<><span className="faint small grow">Emails are prepared as previews. Not sent.</span><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="applications.write" disabled={!msg.trim()} onClick={go}>Set Info requested</Btn></>}>
    <Field label="Question" hint="Saved on each application's history and placed into its email preview."><textarea className="textarea" value={msg} onChange={e => setMsg(e.target.value)} data-autofocus /></Field>
  </Modal>
}

// ------------------------------------------------------------ Drawer
function AppDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const ctx = useApp(id)
  const [info, setInfo] = useState(false)
  const pastCount = useDB(d => ctx ? d.participants.filter(p => p.contactId === ctx.a.contactId && p.status === 'attended').length : 0, [ctx?.a.contactId])
  if (!ctx) return <Drawer open onClose={onClose} title="Application not found"><Empty title="This application no longer exists" /></Drawer>
  const { a, contact, exp } = ctx
  return <Drawer open wide onClose={onClose} title={fullName(contact)} sub={<span className="row gap8 wrap">{a.ref} · {KIND_LABEL[a.kind]}<Status value={a.status} label={STATUS_LABEL[a.status]} /></span>}
    actions={<Btn size="sm" icon="ext" to={`/applications/${a.id}`}>Open full page</Btn>}
    footer={<DecisionButtons a={a} size="sm" onRequestInfo={() => setInfo(true)} onResult={r => { if (r.to === 'accepted') toast(<>Accepted. <A to={`/applications/${a.id}`} className="strong">See what changed</A></>) }} />}>
    <div className="col gap16">
      <div className="row wrap gap12 small muted"><span>Submitted <When iso={a.submittedAt} /></span><span>{SOURCE_LABEL[a.source]}</span><DivTag id={a.division} />{a.priority === 'high' && <Badge tone="warn" plain>High priority</Badge>}</div>
      <section className="panel"><div className="panel-b"><ContactLink id={a.contactId} sub={`${contact?.email ?? ''} · ${contact?.city ?? ''}${pastCount ? ` · ${plural(pastCount, 'past retreat')}` : ''}`} /></div></section>
      {exp && <section className="panel"><div className="panel-h"><h3>Experience</h3></div><div className="panel-b"><ExperienceCapacity exp={exp} /></div></section>}
      <section className="panel"><div className="panel-h"><h3>Answers</h3></div><div className="panel-b"><Answers a={a} /></div></section>
      <section className="panel"><div className="panel-h"><h3>Review</h3></div><div className="panel-b"><ReviewerFollowUp a={a} /></div></section>
      <section className="panel"><div className="panel-h"><h3>Internal notes</h3></div><div className="panel-b"><InternalNotes appId={a.id} compact /></div></section>
      <section className="panel"><div className="panel-h"><h3>Status history</h3></div><div className="panel-b"><History a={a} /></div></section>
    </div>
    {info && <RequestInfoModal app={a} onClose={() => setInfo(false)} />}
  </Drawer>
}

// ------------------------------------------------------------ Partial submissions
function Partials({ division }: { division: DivisionId | '' }) {
  const [showClosed, setShowClosed] = useState(false)
  const [taskFor, setTaskFor] = useState<PartialSubmission | null>(null)
  const meta = applications.FORM_META
  const list = useDB(d => d.partials.filter(p => (showClosed || p.status === 'in-progress' || p.status === 'abandoned') && (!division || meta[p.formKey].division === division)), [showClosed, division])
  const open = (p: PartialSubmission) => p.status === 'in-progress' || p.status === 'abandoned'
  const dismiss = async (p: PartialSubmission) => {
    const ok = await confirm({ title: 'Dismiss this partial submission?', body: <p>{p.name ?? p.email ?? 'This visitor'} drops off the follow-up list. The record is kept and shows under "Show converted and dismissed".</p>, confirmLabel: 'Dismiss' })
    if (ok) attempt(() => applications.dismissPartial(p.id), 'Dismissed')
  }
  const actions = (p: PartialSubmission, size: 'xs' | 'sm') => <div className="row gap4" onClick={e => e.stopPropagation()}><Btn size={size} icon="checks" perm="tasks.write" onClick={() => setTaskFor(p)}>Follow-up task</Btn><Btn size={size} variant="ghost" onClick={() => void dismiss(p)}>Dismiss</Btn></div>
  const cols: Column<PartialSubmission>[] = [
    { key: 'who', header: 'Person', sort: p => p.name ?? p.email ?? '', render: p => <div style={{ minWidth: 0 }}><div className="strong ellipsis">{p.name ?? <span className="faint">Name not given yet</span>}</div><div className="xs faint ellipsis">{p.email ?? 'No email yet'}</div></div> },
    { key: 'form', header: 'Form', sort: p => meta[p.formKey].title, render: p => <div><div className="small">{meta[p.formKey].title}</div><DivTag id={meta[p.formKey].division} short /></div> },
    { key: 'step', header: 'Progress', sort: p => p.step / p.totalSteps, render: p => <div style={{ width: 110 }}><div className="xs muted" style={{ marginBottom: 4 }}>Step {p.step} of {p.totalSteps}</div><Progress value={p.step} max={p.totalSteps} /></div> },
    { key: 'answers', header: 'Answers so far', render: p => <div className="col" style={{ gap: 2, maxWidth: 340 }}>{Object.entries(p.answers).map(([k, v]) => <div key={k} className="xs" style={{ lineHeight: 1.45 }}><span className="faint">{answerLabel(k)}: </span><SafeAnswer text={v} /></div>)}</div> },
    { key: 'status', header: 'Status', sort: p => p.status, render: p => <Status value={p.status} /> },
    { key: 'upd', header: 'Last activity', sort: p => p.updatedAt, render: p => <span className="small muted"><When iso={p.updatedAt} /></span> },
    { key: 'act', header: '', render: p => open(p) ? actions(p, 'xs') : p.convertedTo ? <A to={p.convertedTo.startsWith('app') ? `/applications/${p.convertedTo}` : `/community/${p.convertedTo}`} className="small">Open record</A> : null },
  ]
  return <>
    <Callout><strong>People who started a public form and stopped.</strong> The website form saves progress automatically after each step (demo), so the team can see who was interested and follow up kindly. Nothing here is an application yet, and nobody has been emailed.</Callout>
    <div className="row mt12 mb12"><span className="small muted grow">{plural(list.length, 'submission')}</span><label className="check small"><input type="checkbox" checked={showClosed} onChange={e => setShowClosed(e.target.checked)} />Show converted and dismissed</label></div>
    <DataTable rows={list} columns={cols} rowKey={p => p.id} initialSort={{ key: 'upd', dir: -1 }} empty={<Empty icon="checks" title="No partial submissions" body="Everyone who started a form either finished it or was followed up." />}
      mobileCard={p => <><div className="row"><span className="strong grow ellipsis">{p.name ?? p.email ?? 'Anonymous visitor'}</span><Status value={p.status} /></div><div className="kv"><span>{meta[p.formKey].title}</span><span>Step {p.step} of {p.totalSteps}</span><span><When iso={p.updatedAt} /></span></div>{open(p) && <div className="mt8">{actions(p, 'sm')}</div>}</>} />
    {taskFor && <NewTask onClose={() => setTaskFor(null)} defaults={{ title: `Follow up with ${taskFor.name ?? taskFor.email ?? 'visitor'}: unfinished ${meta[taskFor.formKey].title.toLowerCase()}`, description: `Stopped at step ${taskFor.step} of ${taskFor.totalSteps} on ${fmtDate(taskFor.updatedAt.slice(0, 10))}. ${taskFor.email ? `Email: ${taskFor.email}.` : 'No email given yet.'} Offer help finishing the form. Any message is prepared as a preview first.`, division: meta[taskFor.formKey].division, dueDate: addDays(today(), 2), priority: 'medium', related: { type: 'partial', id: taskFor.id } }} />}
  </>
}
