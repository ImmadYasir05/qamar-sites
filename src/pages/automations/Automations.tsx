// Automation centre: list, visual editor, templates, scheduled checks, run history and safeguards.
import { useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { Automation } from '@/data/types'
import { PageHeader, Tabs, Btn, Switch, Status, Badge, DataTable, type Column, Panel, Modal, Empty, Menu, attempt, Stat, Callout } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB } from '@/data/db'
import { core, automations } from '@/services'
import { setQuery } from '@/lib/router'
import { relTime, plural } from '@/lib/format'
import { TEMPLATES, fromTemplate, SCHEDULED, ACTION_ICON, type AutomationTemplate } from './templates'
import { AutomationEditor, Safeguards, runScheduledCheck } from './Editor'
import { RunHistory, AUTO_CSS } from './Runs'

type Tab = 'automations' | 'runs'

export default function Automations({ query }: PageProps) {
  const id = query.get('id')
  const tab: Tab = query.get('tab') === 'runs' ? 'runs' : 'automations'
  const [gallery, setGallery] = useState(query.get('new') === '1')
  const counts = useDB(d => ({ autos: d.automations.length, enabled: d.automations.filter(a => a.enabled).length, runs: d.automationRuns.length, errors: d.automationRuns.filter(r => r.status === 'error' && !r.test).length, dup: d.automationRuns.filter(r => r.status === 'duplicate-prevented').length }))

  if (id) return <><style>{AUTO_CSS}</style><AutomationEditor key={id} id={id} /></>

  return <>
    <style>{AUTO_CSS}</style>
    <PageHeader title="Automations" crumbs={[{ label: 'Workspace' }, { label: 'Automations' }]}
      sub="Internal workflows that prepare work for the team. Nothing is sent, charged or published automatically."
      actions={<>
        <Menu align="end" items={[{ header: 'Simulate a scheduled check' }, ...SCHEDULED.map(ev => ({ label: automations.EVENT_LABEL[ev], icon: 'refresh', perm: 'automations.manage' as const, onClick: () => runScheduledCheck(ev) }))]} trigger={p => <Btn icon="refresh" {...p}>Run scheduled check now</Btn>} />
        <Btn variant="primary" icon="plus" perm="automations.manage" onClick={() => setGallery(true)}>New automation</Btn>
      </>} />
    <div className="stats mb16">
      <Stat label="Automations" value={counts.autos} hint={`${counts.enabled} enabled`} />
      <Stat label="Runs recorded" value={counts.runs} onClick={() => setQuery({ tab: 'runs' })} />
      <Stat label="Duplicates prevented" value={counts.dup} hint="Idempotency keys" />
      <Stat label="Errors" value={<span style={{ color: counts.errors ? 'var(--bad)' : undefined }}>{counts.errors}</span>} onClick={() => setQuery({ tab: 'runs' })} hint={counts.errors ? 'Needs a look' : 'None'} />
    </div>
    <Tabs<Tab> value={tab} onChange={t => setQuery({ tab: t === 'automations' ? undefined : t })} tabs={[{ id: 'automations', label: 'Automations', count: counts.autos }, { id: 'runs', label: 'Run history', count: counts.runs }]} />
    {tab === 'automations' ? <div className="grid g-main">
      <div className="col gap16" style={{ minWidth: 0 }}>
        <AutomationList />
        <div>
          <div className="section-title">Start from a template <span className="faint xs end">Created paused so you can review first</span></div>
          <TemplateGrid onPick={create} />
        </div>
      </div>
      <div className="col gap16">
        <Panel title="Safeguards" sub="How automations stay safe"><Safeguards /></Panel>
        <ErrorPanel />
      </div>
    </div> : <RunHistory />}
    {gallery && <Gallery onClose={() => { setGallery(false); if (query.get('new')) setQuery({ new: undefined }) }} />}
  </>
}

function create(t: AutomationTemplate | null) {
  const a = fromTemplate(t)
  if (attempt(() => { core.require('automations.manage'); automations.saveAutomation(a); return true }, 'Created as a paused automation. Review it, then enable.')) setQuery({ id: a.id, new: undefined })
}

function AutomationList() {
  const rows = useDB(d => d.automations.map(a => { const runs = d.automationRuns.filter(r => r.automationId === a.id && !r.test); return { a, runs: runs.length, last: runs[0] } }))
  const canManage = useDB(() => core.can('automations.manage'))
  const toggle = (a: Automation, v: boolean) => attempt(() => { core.require('automations.manage'); automations.setEnabled(a.id, v) }, `${a.name} ${v ? 'enabled' : 'paused'}`)
  type R = (typeof rows)[number]
  const cols: Column<R>[] = [
    { key: 'on', header: 'On', width: 52, render: r => <span onClick={e => e.stopPropagation()}><Switch checked={r.a.enabled} disabled={!canManage} onChange={v => toggle(r.a, v)} /></span> },
    { key: 'name', header: 'Automation', sort: r => r.a.name, render: r => <div style={{ minWidth: 0 }}><div className="strong ellipsis">{r.a.name}</div><div className="xs faint ellipsis">When: {automations.EVENT_LABEL[r.a.trigger]}</div></div> },
    { key: 'steps', header: 'Steps', render: r => <span className="row gap4 faint" title={r.a.actions.map(x => automations.ACTION_LABEL[x.type]).join(' → ')}>{r.a.actions.slice(0, 5).map(x => <Icon key={x.id} name={ACTION_ICON[x.type]} size={14} />)}{r.a.actions.length > 5 && <span className="xs">+{r.a.actions.length - 5}</span>}</span> },
    { key: 'last', header: 'Last run', sort: r => r.last?.at ?? '', render: r => r.last ? <span className="row gap8"><Status value={r.last.status} /><span className="xs faint">{relTime(r.last.at)}</span></span> : <span className="faint small">Never</span> },
    { key: 'runs', header: 'Runs', num: true, sort: r => r.runs, render: r => <span className="tnum small">{r.runs}</span> },
  ]
  return <DataTable rows={rows} columns={cols} rowKey={r => r.a.id} onRowClick={r => setQuery({ id: r.a.id })}
    empty={<Empty icon="bolt" title="No automations yet" body="Start from a template below." />}
    mobileCard={r => <div className="row" style={{ alignItems: 'flex-start' }}><div className="grow"><div className="strong">{r.a.name}</div><div className="kv"><span>{automations.EVENT_LABEL[r.a.trigger]}</span>{r.last && <Status value={r.last.status} />}<span>{plural(r.runs, 'run')}</span></div></div><span onClick={e => e.stopPropagation()}><Switch checked={r.a.enabled} disabled={!canManage} onChange={v => toggle(r.a, v)} /></span></div>} />
}

function TemplateGrid({ onPick }: { onPick: (t: AutomationTemplate | null) => void }) {
  const canManage = useDB(() => core.can('automations.manage'))
  const existing = useDB(d => new Set(d.automations.map(a => a.templateKey).filter(Boolean)))
  const off = !canManage ? { opacity: .6, cursor: 'not-allowed' } : {}
  return <div className="grid g3" style={{ gap: 10 }}>
    {TEMPLATES.map(t => <button key={t.key} className="auto-gal" disabled={!canManage} title={!canManage ? 'Your role can\'t do this (needs automations.manage)' : undefined} onClick={() => onPick(t)} style={off}>
      <div className="row"><span className="strong small grow">{t.name}</span>{existing.has(t.key) && <Badge plain>In use</Badge>}</div>
      <div className="xs faint">{automations.EVENT_LABEL[t.trigger]}</div>
      <div className="xs muted">{t.description}</div>
      <div className="row gap4 faint mt4">{t.actions.map((a, i) => <Icon key={i} name={ACTION_ICON[a.type]} size={13} />)}<span className="xs end">{plural(t.actions.length, 'step')}</span></div>
    </button>)}
    <button className="auto-gal" disabled={!canManage} onClick={() => onPick(null)} style={{ borderStyle: 'dashed', ...off }}>
      <div className="row"><Icon name="plus" size={14} /><span className="strong small">Blank automation</span></div>
      <div className="xs faint">Choose a trigger, conditions and internal actions yourself.</div>
    </button>
  </div>
}

function Gallery({ onClose }: { onClose: () => void }) {
  return <Modal open onClose={onClose} size="wide" title="New automation" sub="Pick a starting point. It is created paused, so nothing runs until you enable it.">
    <TemplateGrid onPick={t => { onClose(); create(t) }} />
  </Modal>
}

function ErrorPanel() {
  const errs = useDB(d => d.automationRuns.filter(r => r.status === 'error' && !r.test).slice(0, 3).map(r => ({ r, name: d.automations.find(a => a.id === r.automationId)?.name ?? 'Automation' })))
  if (!errs.length) return null
  return <Panel title="Needs attention">
    <div className="col gap8">{errs.map(({ r, name }) => <Callout key={r.id} tone="bad"><div className="strong">{name}</div><div>{r.error}</div><div className="row mt4"><span className="xs faint">{relTime(r.at)}</span><button className="btn xs end" onClick={() => setQuery({ tab: 'runs' })}>View runs</button></div></Callout>)}
      <div className="xs faint">Payment links need Stripe connected, so reminder previews that include one stop here instead of guessing.</div>
    </div>
  </Panel>
}
