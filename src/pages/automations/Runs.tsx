import { useMemo, useState } from 'react'
import type { AutomationRun, DB, Ref } from '@/data/types'
import { DataTable, type Column, Drawer, Status, Badge, Callout, KV, Empty, A, Modal, Btn, useLocalState, type Tone } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB } from '@/data/db'
import { automations } from '@/services'
import { fmtDateTime, relTime, fullName } from '@/lib/format'
import { ACTION_ICON } from './templates'

export function subjectInfo(r: Ref | undefined, d: DB): { label: string; to?: string; kind: string } | null {
  if (!r) return null
  switch (r.type) {
    case 'application': { const a = d.applications.find(x => x.id === r.id); const c = d.contacts.find(x => x.id === a?.contactId); return { kind: 'Application', label: a ? `${a.ref}${c ? ` · ${fullName(c)}` : ''}` : 'Application', to: `/applications/${r.id}` } }
    case 'experience': { const e = d.experiences.find(x => x.id === r.id); return { kind: 'Experience', label: e?.title ?? 'Experience', to: `/experiences/${r.id}` } }
    case 'invoice': { const i = d.invoices.find(x => x.id === r.id); const c = d.contacts.find(x => x.id === i?.contactId); return { kind: 'Invoice', label: i ? `${i.number}${c ? ` · ${fullName(c)}` : ''}` : 'Invoice', to: `/finance?tab=invoices&invoice=${r.id}` } }
    case 'pass': { const p = d.passes.find(x => x.id === r.id); const c = d.contacts.find(x => x.id === p?.contactId); return { kind: 'Class pass', label: c ? `Pass · ${fullName(c)}` : 'Class pass', to: c ? `/community/${c.id}` : undefined } }
    case 'partial': { const p = d.partials.find(x => x.id === r.id); return { kind: 'Unfinished form', label: p?.name ?? p?.email ?? 'Unfinished form', to: '/applications?tab=partial' } }
    case 'contact': { const c = d.contacts.find(x => x.id === r.id); return { kind: 'Contact', label: c ? fullName(c) : 'Contact', to: `/community/${r.id}` } }
    default: return { kind: r.type, label: r.type }
  }
}
export function SubjectLink({ r }: { r?: Ref }) {
  const info = useDB(d => subjectInfo(r, d), [r?.type, r?.id])
  if (!info) return <span className="faint">No record</span>
  return info.to ? <span onClick={e => e.stopPropagation()}><A to={info.to} className="auto-link">{info.label}</A></span> : <span>{info.label}</span>
}

export const STEP_TONE: Record<AutomationRun['steps'][number]['status'], Tone> = { done: 'ok', preview: 'gold', skipped: 'neutral', error: 'bad' }
export function Steps({ run }: { run: AutomationRun }) {
  return <ol className="auto-steps">{run.steps.map((s, i) => <li key={i} data-s={s.status}>
    <span className="n">{s.status === 'error' ? <Icon name="warn" size={13} /> : s.status === 'done' ? <Icon name="check" size={13} /> : s.status === 'preview' ? <Icon name="eye" size={13} /> : <Icon name="dot" size={13} />}</span>
    <div className="grow" style={{ minWidth: 0 }}>
      <div className="row"><Icon name={ACTION_ICON[s.action]} size={14} className="faint" /><span className="strong small grow">{automations.ACTION_LABEL[s.action]}</span><Badge tone={STEP_TONE[s.status]} plain>{s.status === 'preview' ? 'Preview' : s.status === 'done' ? 'Done' : s.status === 'skipped' ? 'Skipped' : 'Error'}</Badge></div>
      <div className="small muted mt4">{s.detail}</div>
    </div>
  </li>)}{!run.steps.length && <li><span className="faint small">No steps recorded.</span></li>}</ol>
}

export function RunHistory({ automationId, compact }: { automationId?: string; compact?: boolean }) {
  const runs = useDB(d => d.automationRuns.filter(r => !automationId || r.automationId === automationId), [automationId])
  const autos = useDB(d => d.automations)
  const [status, setStatus] = useState('')
  const [showTests, setShowTests] = useLocalState('auto.runs.tests', true)
  const [openId, setOpenId] = useState<string | null>(null)
  const rows = useMemo(() => runs.filter(r => (!status || r.status === status) && (showTests || !r.test)), [runs, status, showTests])
  const cols: Column<AutomationRun>[] = [
    { key: 'at', header: 'Time', sort: r => r.at, render: r => <span className="small tnum" title={fmtDateTime(r.at)}>{relTime(r.at)}</span> },
    ...(!automationId ? [{ key: 'auto', header: 'Automation', render: (r: AutomationRun) => <span className="strong ellipsis" style={{ display: 'block', maxWidth: 240 }}>{autos.find(a => a.id === r.automationId)?.name ?? 'Deleted automation'}</span> }] : []),
    { key: 'subject', header: 'Record', render: r => <SubjectLink r={r.subject} /> },
    { key: 'status', header: 'Result', sort: r => r.status, render: r => <span className="row gap4"><Status value={r.status} />{r.test && <Badge plain>Test</Badge>}</span> },
    { key: 'steps', header: 'Steps', num: true, render: r => <span className="small tnum faint">{r.steps.length}</span> },
  ]
  const open = runs.find(r => r.id === openId)
  return <div className="col gap8">
    <div className="filters" style={{ marginBottom: 0 }}>
      <select className="select sm" style={{ width: 'auto' }} value={status} onChange={e => setStatus(e.target.value)} aria-label="Result"><option value="">All results</option>{(['success', 'skipped', 'duplicate-prevented', 'error'] as const).map(s => <option key={s} value={s}>{s === 'duplicate-prevented' ? 'Duplicate prevented' : s[0].toUpperCase() + s.slice(1)}</option>)}</select>
      <label className="check small"><input type="checkbox" checked={showTests} onChange={e => setShowTests(e.target.checked)} />Include test runs</label>
      <span className="end small faint">{rows.length} run{rows.length === 1 ? '' : 's'}</span>
    </div>
    <DataTable rows={rows} columns={cols} rowKey={r => r.id} onRowClick={r => setOpenId(r.id)} initialSort={{ key: 'at', dir: -1 }} pageSize={compact ? 8 : 20}
      empty={<Empty icon="history" title="No runs yet" body="Runs appear when a trigger fires, a scheduled check runs or you test an automation." />}
      mobileCard={r => <><div className="strong">{autos.find(a => a.id === r.automationId)?.name}</div><div className="kv"><Status value={r.status} />{r.test && <Badge plain>Test</Badge>}<span>{relTime(r.at)}</span></div></>} />
    {open && <RunDrawer run={open} onClose={() => setOpenId(null)} />}
  </div>
}

export function RunDrawer({ run, onClose }: { run: AutomationRun; onClose: () => void }) {
  const auto = useDB(d => d.automations.find(a => a.id === run.automationId), [run.automationId])
  return <Drawer open onClose={onClose} title={auto?.name ?? 'Automation run'} sub={<span className="row gap8"><Status value={run.status} />{run.test && <Badge plain>Test run · nothing changed</Badge>}</span>}>
    <div className="col gap16">
      {run.error && <Callout tone="bad"><strong>Could not finish.</strong> {run.error}</Callout>}
      {run.status === 'duplicate-prevented' && <Callout tone="info">This automation already ran for this record, so the idempotency key stopped it from running twice.</Callout>}
      {run.status === 'skipped' && <Callout>The trigger fired but the conditions were not met, so no action ran.</Callout>}
      <KV items={[
        ['Trigger', automations.EVENT_LABEL[run.event]],
        ['Record', <SubjectLink r={run.subject} />],
        ['When', fmtDateTime(run.at)],
        ['Idempotency key', <code style={{ wordBreak: 'break-all' }}>{run.idempotencyKey}</code>],
      ]} />
      <div><div className="section-title">Steps</div><Steps run={run} /></div>
      {auto && <A to={`/automations?id=${auto.id}`} className="auto-link small">Open the automation</A>}
    </div>
  </Drawer>
}

export function TestResult({ run, onClose }: { run: AutomationRun; onClose: () => void }) {
  return <Modal open onClose={onClose} title="Test run preview" sub="Execution preview with a sample record. Nothing was created, sent or changed." footer={<Btn variant="primary" onClick={onClose}>Done</Btn>}>
    <div className="col gap12">
      {run.status === 'skipped' ? <Callout>Conditions were not met by the sample record, so the actions would not run.</Callout> : <Callout tone="ok" icon="eye">Every step below is a preview. The run is saved in history and marked as a test.</Callout>}
      <KV items={[['Sample record', <SubjectLink r={run.subject} />], ['Key', <code>{run.idempotencyKey}</code>]]} />
      <Steps run={run} />
    </div>
  </Modal>
}

export const AUTO_CSS = `
.auto-link { text-decoration: underline; text-decoration-color: var(--line-2); text-underline-offset: 2px }
.auto-link:hover { text-decoration-color: currentColor }
.auto-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0; position: relative }
.auto-steps li { display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--line) } .auto-steps li:last-child { border-bottom: 0 }
.auto-steps .n { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; flex: none; background: var(--surface-2); color: var(--text-3) }
.auto-steps li[data-s='done'] .n { background: var(--ok-soft); color: var(--ok) } .auto-steps li[data-s='preview'] .n { background: var(--gold-soft); color: var(--gold) } .auto-steps li[data-s='error'] .n { background: var(--bad-soft); color: var(--bad) }
.auto-flow { display: flex; flex-direction: column; align-items: stretch; max-width: 760px }
.auto-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); position: relative }
.auto-card > .h { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--line) }
.auto-card > .b { padding: 12px 14px }
.auto-card .ic { width: 28px; height: 28px; border-radius: 7px; display: grid; place-items: center; flex: none; background: var(--surface-2); color: var(--text-2) }
.auto-card.trigger .ic { background: var(--rust-soft); color: var(--rust) } .auto-card.cond .ic { background: var(--info-soft); color: var(--info) } .auto-card.act .ic { background: var(--olive-soft); color: var(--olive-text) }
.auto-card .eyebrow { margin-bottom: 1px }
.auto-join { width: 2px; height: 18px; background: var(--line-2); margin: 0 auto; position: relative }
.auto-join::after { content: ''; position: absolute; left: -3px; bottom: -2px; width: 8px; height: 8px; border-right: 2px solid var(--line-2); border-bottom: 2px solid var(--line-2); transform: rotate(45deg) }
.auto-add { align-self: center; margin-top: 4px }
.auto-cond { display: grid; grid-template-columns: minmax(0, 1fr) 120px minmax(0, 1fr) 28px; gap: 8px; align-items: center }
.auto-cond + .auto-cond { margin-top: 8px }
.auto-gal { text-align: left; border: 1px solid var(--line); border-radius: 9px; background: var(--raised); padding: 12px; cursor: pointer; transition: border-color var(--t), box-shadow var(--t); display: flex; flex-direction: column; gap: 6px }
.auto-gal:hover { border-color: var(--line-2); box-shadow: var(--shadow-1) }
.auto-guard li { display: flex; gap: 8px; align-items: flex-start; padding: 6px 0; font-size: 12.5px; color: var(--text-2) } .auto-guard li svg { color: var(--ok); flex: none; margin-top: 2px }
.auto-guard { list-style: none; margin: 0; padding: 0 }
@media (max-width: 640px) { .auto-cond { grid-template-columns: minmax(0, 1fr) 100px; } .auto-cond > :nth-child(3) { grid-column: 1 / 2 } }
`
