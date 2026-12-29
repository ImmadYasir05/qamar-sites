import { useEffect, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import { useDB } from '@/data/db'
import { core } from '@/services'
import { PageHeader, Btn, Badge, Status, Panel, Empty, Callout, Capacity, DivTag, When, Tabs, MoreMenu, A, Avatar, toast } from '@/ui/kit'
import { EmailPreview } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { NewTask } from '@/shell/QuickCreate'
import { fullName, fmtDate, plural, relDay, dueLabel } from '@/lib/format'
import { STATUS_LABEL, KIND_LABEL, SOURCE_LABEL, Answers, History, InternalNotes, ExperienceCapacity, ReviewerFollowUp, DecisionButtons, RequestInfoModal, emailExtras, useApp, useRelatedTasks, latestAcceptRun, type DecideResult } from './shared'

type TplKey = 'app_received' | 'app_accepted' | 'info_requested'
const TPL_TABS: { id: TplKey; label: string }[] = [{ id: 'app_received', label: 'Received' }, { id: 'info_requested', label: 'Info requested' }, { id: 'app_accepted', label: 'Accepted' }]

export default function ApplicationPage({ params }: PageProps) {
  const id = params[0]
  const ctx = useApp(id)
  const [info, setInfo] = useState(false)
  const [task, setTask] = useState(false)
  const [accepted, setAccepted] = useState<DecideResult | null>(null)
  const [tpl, setTpl] = useState<TplKey>('app_received')

  useEffect(() => { if (ctx) core.trackRecent('application', id, `${ctx.a.ref} · ${fullName(ctx.contact)}`, `/applications/${id}`) }, [id, !!ctx]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ctx?.a.status === 'accepted') setTpl('app_accepted'); else if (ctx?.a.status === 'info-requested') setTpl('info_requested') }, [ctx?.a.status])

  const side = useDB(d => {
    if (!ctx) return null
    const c = ctx.contact
    const past = d.participants.filter(p => p.contactId === ctx.a.contactId && p.status === 'attended')
    const others = d.applications.filter(x => x.contactId === ctx.a.contactId && x.id !== ctx.a.id)
    const lastInfo = [...ctx.a.history].reverse().find(h => h.to === 'info-requested')?.note?.replace(/^Requested:\s*/, '')
    return { c, past: past.length, pastTitles: past.map(p => d.experiences.find(e => e.id === p.experienceId)?.title).filter(Boolean) as string[], others, lastInfo, templates: d.emailTemplates, divisions: d.divisions }
  }, [ctx?.a.id, ctx?.a.history.length])
  const tasks = useRelatedTasks(ctx?.a)
  const canDecide = useDB(() => core.can('applications.decide'))

  if (!ctx || !side) return <><PageHeader title="Application" crumbs={[{ label: 'Applications', to: '/applications' }, { label: 'Not found' }]} /><Empty icon="search" title="Application not found" body="It may have been removed, or the demo data was reset." action={<Btn to="/applications">Back to applications</Btn>} /></>
  const { a, contact, exp } = ctx
  const template = side.templates.find(t => t.key === tpl)

  return <>
    <PageHeader title={fullName(contact)} crumbs={[{ label: 'Applications', to: '/applications' }, { label: a.ref }]}
      sub={<>{a.ref} · {KIND_LABEL[a.kind]}{exp ? <> · <A to={`/experiences/${exp.id}`}>{exp.title}</A></> : null}</>}
      meta={<><Status value={a.status} label={STATUS_LABEL[a.status]} /><span className="small muted">Submitted <When iso={a.submittedAt} /></span><span className="small muted row gap4"><Icon name={a.source === 'website' || a.source === 'demo-public-form' ? 'globe' : 'file'} size={13} />{SOURCE_LABEL[a.source]}</span><DivTag id={a.division} />{a.priority === 'high' && <Badge tone="warn" plain>High priority</Badge>}</>}
      actions={<><Btn size="sm" icon="user" to={`/community/${a.contactId}`}>Contact profile</Btn><MoreMenu items={[{ label: 'Create task', icon: 'checks', onClick: () => setTask(true), perm: 'tasks.write' }, { label: 'Copy reference', icon: 'copy', onClick: () => { void navigator.clipboard?.writeText(a.ref); toast(`Copied ${a.ref}`) } }, { sep: true }, { label: 'Back to pipeline', icon: 'board', to: '/applications' }]} /></>} />

    <div className="grid g-main" style={{ alignItems: 'start' }}>
      <div className="col gap16">
        {accepted && <AcceptedSummary appId={a.id} result={accepted} expId={exp?.id} onDismiss={() => setAccepted(null)} />}

        <Panel title="Decision" sub={canDecide ? 'Made by a person. Nothing here decides automatically.' : undefined}>
          <DecisionButtons a={a} guide onRequestInfo={() => setInfo(true)} onResult={r => { if (r.to === 'accepted') { setAccepted(r); setTpl('app_accepted'); window.scrollTo({ top: 0, behavior: 'smooth' }) } else setAccepted(null) }} />
        </Panel>

        <Panel title="Answers" sub={`${plural(a.answers.length, 'question')} from the application form`}><Answers a={a} /></Panel>

        <Panel title="Communication previews" sub="How each message would look for this applicant" actions={<Status value="preview-not-sent" />}>
          <Tabs value={tpl} onChange={setTpl} tabs={TPL_TABS} />
          {template ? <EmailPreview subject={template.subject} preview={template.preview} blocks={template.blocks} contact={contact} experience={exp} category="transactional" extra={emailExtras(a, exp, side.lastInfo)} /> : <div className="faint small">Template not found.</div>}
          <div className="xs faint mt8">Nothing is sent from the demonstration. Sending needs the approved email integration (Settings → Integrations).</div>
        </Panel>

        <Panel title="Internal notes"><InternalNotes appId={a.id} /></Panel>
        <Panel title="Status history"><History a={a} /></Panel>
      </div>

      <div className="col gap16">
        <Panel title="Applicant" actions={<Btn size="xs" variant="ghost" to={`/community/${a.contactId}`} iconRight="chevron">Profile</Btn>}>
          <div className="row gap12"><Avatar name={fullName(contact)} size="lg" /><div style={{ minWidth: 0 }}><A to={`/community/${a.contactId}`} className="strong">{fullName(contact)}</A><div className="xs faint ellipsis">{contact?.email}</div><div className="xs faint">{contact?.city}{contact?.region ? `, ${contact.region}` : ''}</div></div></div>
          <div className="row wrap gap8 mt12">{contact?.divisions.map(dv => <DivTag key={dv} id={dv} short />)}</div>
          <div className="col gap4 mt12 small">
            <div className="row between"><span className="muted">Past retreats</span><span className="strong tnum">{side.past}</span></div>
            {side.pastTitles.length > 0 && <div className="xs faint">{side.pastTitles.join(', ')}</div>}
            <div className="row between"><span className="muted">Other applications</span><span className="strong tnum">{side.others.length}</span></div>
            {side.others.slice(0, 3).map(o => <A key={o.id} to={`/applications/${o.id}`} className="xs row gap4"><span className="tnum">{o.ref}</span><span className="faint">{KIND_LABEL[o.kind]} · {STATUS_LABEL[o.status]}</span></A>)}
          </div>
          <div className="mt12"><Callout icon="lock">Health, passport and emergency-contact details are never collected here. Restricted secure workflow (production only).</Callout></div>
        </Panel>

        {exp ? <Panel title="Experience"><ExperienceCapacity exp={exp} /></Panel> : <Panel title="Experience"><div className="small muted">{KIND_LABEL[a.kind]} applications are not tied to a fixed-capacity experience.</div></Panel>}

        <Panel title="Review"><ReviewerFollowUp a={a} /></Panel>

        <Panel title="Related tasks" actions={<Btn size="xs" variant="ghost" icon="plus" perm="tasks.write" onClick={() => setTask(true)}>Task</Btn>} tight>
          {tasks.length ? <div className="divide">{tasks.map(t => <A key={t.id} to={`/operations?task=${t.id}`} className="list-row"><Icon name={t.status === 'done' ? 'checkCircle' : 'checks'} size={15} /><div className="grow" style={{ minWidth: 0 }}><div className="small ellipsis" style={t.status === 'done' ? { textDecoration: 'line-through', color: 'var(--text-3)' } : undefined}>{t.title}</div><div className="xs faint">{t.dueDate ? dueLabel(t.dueDate) : 'No due date'}</div></div><Status value={t.status} /></A>)}</div> : <div className="faint small" style={{ padding: '8px 14px' }}>No related tasks.</div>}
        </Panel>
      </div>
    </div>

    {info && <RequestInfoModal app={a} onClose={() => setInfo(false)} onDone={() => setTpl('info_requested')} />}
    {task && <NewTask onClose={() => setTask(false)} defaults={{ title: `${a.ref}: follow up with ${fullName(contact)}`, division: a.division, related: { type: 'application', id: a.id }, description: exp ? `About ${exp.title}.` : '' }} />}
  </>
}

/** What changed after an acceptance: participant, capacity, task and automation run. */
function AcceptedSummary({ appId, result, expId, onDismiss }: { appId: string; result: DecideResult; expId?: string; onDismiss: () => void }) {
  const info = useDB(d => {
    const run = latestAcceptRun(appId, d)
    const auto = run ? d.automations.find(x => x.id === run.automationId) : undefined
    const app = d.applications.find(x => x.id === appId)
    const c = d.contacts.find(x => x.id === app?.contactId)
    const task = c ? d.tasks.find(t => t.title.includes(`${c.firstName} ${c.lastName}`) && t.related?.id === expId) : undefined
    return { run, auto, task, c }
  }, [appId, expId])
  return <section className="panel" style={{ borderColor: 'color-mix(in srgb, var(--ok) 35%, var(--line))' }}>
    <div className="panel-h" style={{ background: 'var(--ok-soft)' }}><Icon name="checkCircle" /><div className="grow"><h3>Accepted. Here is what changed</h3><div className="xs faint">Recorded in the audit log. No email was sent.</div></div><Btn size="xs" variant="ghost" icon="x" title="Dismiss" onClick={onDismiss} /></div>
    <div className="panel-b col gap12">
      <div className="grid g3">
        <div className="col gap4"><span className="xs faint">Participant record</span>{result.participantId && expId ? <A to={`/experiences/${expId}?tab=participants`} className="strong">Created · open participants</A> : <span className="small">Status updated</span>}</div>
        <div className="col gap4"><span className="xs faint">Places taken</span>{result.before !== undefined && result.capacity ? <><span className="strong tnum">{result.before} → {result.after} of {result.capacity}</span><Capacity compact taken={result.after ?? 0} capacity={result.capacity} /></> : <span className="small muted">No capacity limit</span>}</div>
        <div className="col gap4"><span className="xs faint">Task created</span>{info.task ? <A to={`/operations?task=${info.task.id}`} className="small strong">{info.task.title}</A> : <span className="small muted">None</span>}{info.task?.dueDate && <span className="xs faint">Due {fmtDate(info.task.dueDate)}</span>}</div>
      </div>
      <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
        <div className="row mb8"><Icon name="bolt" size={14} /><span className="small strong grow">{info.auto ? `Automation: ${info.auto.name}` : 'Automation'}</span>{info.run && <Status value={info.run.status} />}</div>
        {info.run ? <div className="divide" style={{ border: '1px solid var(--line)', borderRadius: 8 }}>{info.run.steps.map((s, i) => <div key={i} className="list-row" style={{ minHeight: 36 }}><span className="xs faint tnum" style={{ width: 14 }}>{i + 1}</span><span className="small grow">{s.detail}</span><Status value={s.status === 'preview' ? 'preview-not-sent' : s.status} /></div>)}</div>
          : <div className="small muted">No automation ran for this acceptance (for example, it is switched off or does not apply to this kind of application). See <A to="/automations">Automations</A>.</div>}
      </div>
    </div>
  </section>
}
