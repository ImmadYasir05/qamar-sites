import { useEffect, useMemo, useState } from 'react'
import type { Automation, AutomationAction, AutomationActionType, AutomationEvent, AutomationRun } from '@/data/types'
import { PageHeader, Btn, Field, Switch, Badge, Status, Callout, Panel, Empty, attempt, confirm, toast, UserSelect, MoreMenu, KV } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB, getDB } from '@/data/db'
import { core, automations } from '@/services'
import { navigate, setQuery } from '@/lib/router'
import { uid } from '@/lib/ids'
import { relTime, plural } from '@/lib/format'
import { ACTION_FIELDS, ACTION_ICON, ACTION_ORDER, FIELDS, OPS, SCHEDULED } from './templates'
import { RunHistory, TestResult } from './Runs'

const EVENTS = Object.keys(automations.EVENT_LABEL) as AutomationEvent[]

export function runScheduledCheck(event: AutomationEvent) {
  if (!core.can('automations.manage')) { toast('Your role can\'t do this (needs automations.manage).', { tone: 'bad' }); return }
  const n = automations.runScheduled(event)
  const label = automations.EVENT_LABEL[event].toLowerCase()
  toast(n ? `Scheduled check found ${plural(n, 'matching record')} (${label}). See run history.` : `Scheduled check ran: no records match (${label}).`, { tone: n ? 'ok' : 'info' })
}

export function AutomationEditor({ id }: { id: string }) {
  const stored = useDB(d => d.automations.find(a => a.id === id), [id])
  const templates = useDB(d => d.emailTemplates)
  const canManage = useDB(() => core.can('automations.manage'))
  const lastRun = useDB(d => d.automationRuns.find(r => r.automationId === id && !r.test), [id])
  const runCount = useDB(d => d.automationRuns.filter(r => r.automationId === id && !r.test).length, [id])
  const [draft, setDraft] = useState<Automation | null>(() => stored ? structuredClone(stored) : null)
  const [testRun, setTestRun] = useState<AutomationRun | null>(null)
  useEffect(() => { if (stored && (!draft || draft.id !== stored.id)) setDraft(structuredClone(stored)) }, [stored?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (stored) core.trackRecent('automation', stored.id, stored.name, `/automations?id=${stored.id}`) }, [stored?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = useMemo(() => !!stored && !!draft && JSON.stringify({ ...stored, updatedAt: '', enabled: false }) !== JSON.stringify({ ...draft, updatedAt: '', enabled: false }), [stored, draft])

  if (!stored || !draft) return <><PageHeader title="Automation" crumbs={[{ label: 'Automations', to: '/automations' }, { label: 'Not found' }]} /><Empty icon="bolt" title="This automation no longer exists" action={<Btn size="sm" to="/automations">Back to automations</Btn>} /></>

  const up = (recipe: (a: Automation) => void) => setDraft(prev => { if (!prev) return prev; const n = structuredClone(prev); recipe(n); return n })
  const save = () => { if (!draft.name.trim()) { toast('Give the automation a name first.', { tone: 'bad' }); return }; if (attempt(() => { core.require('automations.manage'); automations.saveAutomation(structuredClone({ ...draft, enabled: stored.enabled, name: draft.name.trim() })); return true }, 'Automation saved')) up(a => { a.name = a.name.trim() }) }
  const toggle = (v: boolean) => attempt(() => { core.require('automations.manage'); automations.setEnabled(stored.id, v) }, v ? 'Automation enabled' : 'Automation paused')
  const test = async () => {
    if (dirty && !await confirm({ title: 'Test the saved version?', body: 'You have unsaved changes. The test run uses the saved version of this automation.', confirmLabel: 'Test saved version' })) return
    const r = attempt(() => automations.testRun(stored.id)); if (r) setTestRun(r)
  }
  const remove = async () => {
    if (!await confirm({ title: 'Delete this automation?', body: `“${stored.name}” will stop running. Its run history stays for the audit trail. You can undo straight after.`, confirmLabel: 'Delete', danger: true })) return
    const copy = structuredClone(stored)
    if (attempt(() => { core.require('automations.manage'); automations.deleteAutomation(stored.id); return true })) {
      navigate('/automations')
      toast('Automation deleted', { action: { label: 'Undo', onClick: () => { automations.saveAutomation(copy); navigate(`/automations?id=${copy.id}`) } } })
    }
  }
  const scheduled = SCHEDULED.includes(draft.trigger)
  const moveAction = (i: number, dir: -1 | 1) => up(a => { const j = i + dir; if (j < 0 || j >= a.actions.length) return; [a.actions[i], a.actions[j]] = [a.actions[j], a.actions[i]] })
  const fieldList = FIELDS[draft.trigger]

  return <>
    <PageHeader title={stored.name} crumbs={[{ label: 'Workspace' }, { label: 'Automations', to: '/automations' }, { label: stored.name }]}
      sub={stored.description || 'Internal actions only. Nothing is sent, charged or published.'}
      meta={<><Status value={stored.enabled ? 'active' : 'paused'} label={stored.enabled ? 'Enabled' : 'Paused'} /><span className="small faint">{runCount} live run{runCount === 1 ? '' : 's'}{lastRun && <> · last {relTime(lastRun.at)} <Status value={lastRun.status} /></>}</span>{dirty && <Badge tone="warn" plain>Unsaved changes</Badge>}</>}
      actions={<>
        <Switch checked={stored.enabled} onChange={toggle} label={stored.enabled ? 'Enabled' : 'Paused'} disabled={!canManage} />
        <Btn icon="play" onClick={test}>Test run</Btn>
        {scheduled && <Btn icon="refresh" perm="automations.manage" onClick={() => runScheduledCheck(stored.trigger)} className="hide-m">Run scheduled check now</Btn>}
        <Btn variant="primary" icon="check" perm="automations.manage" disabled={!dirty} onClick={save}>Save</Btn>
        <MoreMenu items={[{ label: 'Discard changes', icon: 'undo', disabled: !dirty, onClick: () => setDraft(structuredClone(stored)) }, { label: 'Duplicate', icon: 'copy', perm: 'automations.manage', onClick: () => { const c = structuredClone(stored); c.id = uid('auto'); c.name = `${stored.name} (copy)`; c.enabled = false; c.createdAt = new Date().toISOString(); c.actions = c.actions.map(a => ({ ...a, id: uid('aa') })); automations.saveAutomation(c); setQuery({ id: c.id }); toast('Duplicated as a paused copy') } }, { sep: true }, { label: 'Delete automation', icon: 'trash', danger: true, perm: 'automations.manage', onClick: remove }]} />
      </>} />
    {!canManage && <div className="mb16"><Callout>Your role can view this automation but not change it (needs automations.manage).</Callout></div>}
    <div className="grid g-main">
      <div className="auto-flow">
        <div className="form-grid mb16">
          <Field label="Name"><input className="input" value={draft.name} disabled={!canManage} onChange={e => up(a => { a.name = e.target.value })} /></Field>
          <Field label="Description"><input className="input" value={draft.description} disabled={!canManage} onChange={e => up(a => { a.description = e.target.value })} placeholder="What this does, in plain words" /></Field>
        </div>

        <section className="auto-card trigger">
          <div className="h"><span className="ic"><Icon name="bolt" /></span><div className="grow"><div className="eyebrow">When</div><div className="strong">{automations.EVENT_LABEL[draft.trigger]}</div></div>{scheduled ? <Badge tone="info" plain>Scheduled check</Badge> : <Badge plain>Event</Badge>}</div>
          <div className="b col gap8">
            <Field label="Trigger"><select className="select" value={draft.trigger} disabled={!canManage} onChange={e => up(a => { a.trigger = e.target.value as AutomationEvent })}>{EVENTS.map(ev => <option key={ev} value={ev}>{automations.EVENT_LABEL[ev]}</option>)}</select></Field>
            <div className="xs faint">{scheduled ? 'Checked once a day in production. Use “Run scheduled check now” to simulate it against the demo records.' : draft.trigger === 'application.accepted' ? 'Fires only after an authorised person accepts an application. The automation never decides.' : 'Fires the moment the event happens inside Command.'}</div>
          </div>
        </section>
        <div className="auto-join" />

        <section className="auto-card cond">
          <div className="h"><span className="ic"><Icon name="filter" /></span><div className="grow"><div className="eyebrow">Only if</div><div className="strong">{draft.conditions.length ? plural(draft.conditions.length, 'condition') + ' must all be true' : 'No conditions: runs every time'}</div></div></div>
          <div className="b">
            {draft.conditions.map((c, i) => <div key={i} className="auto-cond">
              <input className="input sm" value={c.field} list={`fields-${draft.trigger}`} disabled={!canManage} onChange={e => up(a => { a.conditions[i].field = e.target.value })} aria-label="Field" placeholder="Field" />
              <select className="select sm" value={c.op} disabled={!canManage} onChange={e => up(a => { a.conditions[i].op = e.target.value as typeof c.op })} aria-label="Operator">{OPS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              <input className="input sm" value={c.value} disabled={!canManage} onChange={e => up(a => { a.conditions[i].value = e.target.value })} aria-label="Value" placeholder={c.op === 'in' ? 'a, b, c' : 'Value'} />
              <Btn size="sm" variant="ghost" icon="x" title="Remove condition" disabled={!canManage} onClick={() => up(a => { a.conditions.splice(i, 1) })} />
            </div>)}
            <datalist id={`fields-${draft.trigger}`}>{fieldList.map(f => <option key={f} value={f} />)}</datalist>
            {canManage && <Btn size="sm" variant="ghost" icon="plus" className={draft.conditions.length ? 'mt8' : ''} onClick={() => up(a => { a.conditions.push({ field: fieldList[0] ?? 'kind', op: 'equals', value: '' }) })}>Add condition</Btn>}
            {fieldList.length > 0 && <div className="xs faint mt8">Fields this trigger provides: {fieldList.map(f => <code key={f} style={{ marginRight: 4 }}>{f}</code>)}</div>}
          </div>
        </section>

        {draft.actions.map((act, i) => <div key={act.id} style={{ display: 'contents' }}>
          <div className="auto-join" />
          <ActionCard act={act} index={i} total={draft.actions.length} canManage={canManage} templates={templates.map(t => ({ key: t.key, name: t.name, category: t.category }))}
            onChange={recipe => up(a => recipe(a.actions[i]))} onMove={dir => moveAction(i, dir)} onRemove={() => up(a => { a.actions.splice(i, 1) })} />
        </div>)}
        <div className="auto-join" />
        {canManage ? <AddAction onAdd={type => up(a => { a.actions.push({ id: uid('aa'), type, config: type === 'create-task' ? { title: 'Follow up with {{name}}', dueInDays: '2', assignee: getDB().settings.currentUserId } : type === 'prepare-email' ? { template: templates[0]?.key ?? '' } : {} }) })} /> : <span className="faint small" style={{ alignSelf: 'center' }}>End of flow</span>}
        {!draft.actions.length && <div className="mt12"><Callout tone="warn">This automation has no actions yet, so it would do nothing.</Callout></div>}
      </div>

      <div className="col gap16">
        <Panel title="Safeguards">
          <Safeguards />
        </Panel>
        <Panel title="Details">
          <KV items={[['Created', relTime(stored.createdAt)], ['Updated', relTime(stored.updatedAt)], ['Template', stored.templateKey ?? <span className="faint">Custom</span>], ['Live runs', runCount]]} />
        </Panel>
      </div>
    </div>
    <div className="mt24"><div className="section-title">Run history</div><RunHistory automationId={stored.id} compact /></div>
    {testRun && <TestResult run={testRun} onClose={() => setTestRun(null)} />}
  </>
}

function ActionCard({ act, index, total, canManage, templates, onChange, onMove, onRemove }: { act: AutomationAction; index: number; total: number; canManage: boolean; templates: { key: string; name: string; category: string }[]; onChange: (recipe: (a: AutomationAction) => void) => void; onMove: (dir: -1 | 1) => void; onRemove: () => void }) {
  const fields = ACTION_FIELDS[act.type] ?? []
  return <section className="auto-card act">
    <div className="h">
      <span className="ic"><Icon name={ACTION_ICON[act.type]} /></span>
      <div className="grow" style={{ minWidth: 0 }}><div className="eyebrow">Step {index + 1}</div><div className="strong ellipsis">{automations.ACTION_LABEL[act.type]}</div></div>
      {canManage && <div className="row gap4"><Btn size="xs" variant="ghost" icon="chevronUp" title="Move up" disabled={index === 0} onClick={() => onMove(-1)} /><Btn size="xs" variant="ghost" icon="chevronDown" title="Move down" disabled={index === total - 1} onClick={() => onMove(1)} /><Btn size="xs" variant="ghost" icon="trash" title="Remove step" onClick={onRemove} /></div>}
    </div>
    <div className="b">
      <div className="form-grid">
        <Field label="Action" className="full"><select className="select sm" value={act.type} disabled={!canManage} onChange={e => onChange(a => { a.type = e.target.value as AutomationActionType; a.config = {} })}>{ACTION_ORDER.map(t => <option key={t} value={t}>{automations.ACTION_LABEL[t]}</option>)}</select></Field>
        {fields.map(f => <Field key={f.key} label={f.label} hint={f.hint} className={f.kind === 'text' && f.key === 'title' ? 'full' : undefined}>
          {f.kind === 'template' ? <select className="select sm" value={act.config[f.key] ?? ''} disabled={!canManage} onChange={e => onChange(a => { a.config[f.key] = e.target.value })}><option value="">Choose a template</option>{templates.map(t => <option key={t.key} value={t.key}>{t.name} ({t.category})</option>)}</select>
            : f.kind === 'user' ? <UserSelect value={act.config[f.key]} onChange={v => canManage && onChange(a => { if (v) a.config[f.key] = v; else delete a.config[f.key] })} />
              : <input className="input sm" type={f.kind === 'number' ? 'number' : 'text'} min={f.kind === 'number' ? 0 : undefined} value={act.config[f.key] ?? ''} disabled={!canManage} onChange={e => onChange(a => { a.config[f.key] = e.target.value })} />}
        </Field>)}
      </div>
      {!fields.length && <div className="xs faint mt8">{DESC[act.type]}</div>}
      {act.type === 'prepare-email' && <div className="xs faint mt8"><Icon name="eye" size={12} /> The email is prepared as a preview for a person to review. It is never sent automatically.</div>}
      {act.type === 'prepare-payment-instructions' && <div className="xs faint mt8"><Icon name="wallet" size={12} /> Prepares the amount to request. A real payment link needs Stripe to be connected.</div>}
    </div>
  </section>
}
const DESC: Partial<Record<AutomationActionType, string>> = {
  'upsert-contact': 'Links the event to an existing contact by email, or notes that a contact is needed. No settings.',
  'add-to-pipeline': 'Places the application in its experience pipeline. No settings.',
  'create-participant': 'Links the participant record created when a person accepts the application. No settings.',
  'update-capacity': 'Recounts places taken for the experience. No settings.',
  'prepare-payment-instructions': 'Uses the experience deposit amount. No settings.',
  'create-checklist': 'Attaches the standard preparation checklist to the participant. No settings.',
  'flag-account': 'Adds the “balance overdue” tag to the contact. No settings.',
}

function AddAction({ onAdd }: { onAdd: (t: AutomationActionType) => void }) {
  const [pick, setPick] = useState<AutomationActionType | ''>('')
  return <div className="row auto-add">
    <select className="select sm" style={{ width: 240 }} value={pick} onChange={e => setPick(e.target.value as AutomationActionType)} aria-label="Action to add"><option value="">Add a step…</option>{ACTION_ORDER.map(t => <option key={t} value={t}>{automations.ACTION_LABEL[t]}</option>)}</select>
    <Btn size="sm" icon="plus" disabled={!pick} onClick={() => { if (pick) { onAdd(pick); setPick('') } }}>Add step</Btn>
  </div>
}

export function Safeguards() {
  return <ul className="auto-guard">
    {[
      'Idempotency keys (automation, event and record) prevent the same automation running twice for one record.',
      'Actions are internal only: tasks, notifications, tags and previews inside Command.',
      'No messages are sent. Emails are prepared as previews for a person to review.',
      'No payments are taken or changed. Payment instructions are drafts until Stripe is connected.',
      'No content is published and no external system is modified.',
      'Decisions such as accepting or declining applications are never automated.',
      'Every run, including tests, is recorded in run history and the audit log.',
    ].map(t => <li key={t}><Icon name="checkCircle" size={14} /><span>{t}</span></li>)}
  </ul>
}
