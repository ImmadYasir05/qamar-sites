import { useEffect, useMemo, useState } from 'react'
import type { AuditLog, Settings } from '@/data/types'
import { Btn, Field, Badge, Callout, Panel, DataTable, type Column, DateRange, SearchInput, attempt, confirm, toast, A, UserAvatar } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB, getDB, resetDemo } from '@/data/db'
import { core } from '@/services'
import { download, fmtDateTime, relTime, dateInTz, addDays, today, plural } from '@/lib/format'
import { SectionHead, useCanManage, ReadOnlyNote } from './OrgSections'
import { writeSettings, changedKeys, recordAudit } from './writer'

// ------------------------------------------------------------ import & export
export function DataSection() {
  const canExport = useDB(() => core.can('settings.manage'))
  const counts = useDB(d => ({ contacts: d.contacts.length, applications: d.applications.length, payments: d.payments.length, tasks: d.tasks.length, audit: d.audit.length }))
  const exportAll = () => {
    if (!core.can('settings.manage')) { toast('Your role can\'t do this (needs settings.manage).', { tone: 'bad' }); return }
    const data = { exportedAt: new Date().toISOString(), note: 'Fictional demonstration data from Sahra Command. Not real people, payments or records.', db: getDB() }
    download(`sahra-command-demo-${today()}.json`, JSON.stringify(data, null, 2), 'application/json')
    recordAudit('data.export', 'All demo data', 'Exported the full demonstration store as JSON')
    toast('Demo data exported as JSON')
  }
  return <>
    <SectionHead title="Data import and export" sub="Bring existing lists in, take data out, and keep a record of every export." />
    <div className="grid g2">
      <Panel title="Import contacts" sub="From the current spreadsheets, Jotform or Google Forms exports">
        <div className="small muted">The importer maps columns, previews duplicates and records consent exactly as given. Nothing is imported without a review step.</div>
        <div className="row mt12"><Btn size="sm" icon="upload" to="/community?tab=import">Open the importer</Btn></div>
      </Panel>
      <Panel title="Export contacts" sub="Filtered CSV exports">
        <div className="small muted">Exports respect the current filters and division, leave out restricted fields and are written to the audit history.</div>
        <div className="row mt12"><Btn size="sm" icon="download" to="/community?tab=export">Open exports</Btn></div>
      </Panel>
    </div>
    <Panel title="Export all demo data" className="mt16" footer={<div className="row"><span className="xs faint grow">Requires settings.manage. The export is recorded in the audit history.</span><Btn icon="download" variant="primary" disabled={!canExport} onClick={exportAll}>Export all demo data as JSON</Btn></div>}>
      <div className="small muted">Downloads the full demonstration store as one JSON file: {plural(counts.contacts, 'contact')}, {plural(counts.applications, 'application')}, {plural(counts.payments, 'simulated payment')}, {plural(counts.tasks, 'task')} and {plural(counts.audit, 'audit entry', 'audit entries')}. Every record is fictional.</div>
    </Panel>
  </>
}

// ------------------------------------------------------------ audit history
export function AuditSection() {
  const audit = useDB(d => d.audit)
  const users = useDB(d => d.users)
  const [actor, setActor] = useState('')
  const [action, setAction] = useState('')
  const [q, setQ] = useState('')
  const [range, setRange] = useState({ from: addDays(today(), -90), to: today() })
  const actions = useMemo(() => [...new Set(audit.map(a => a.action.split('.')[0]))].sort(), [audit])
  const rows = useMemo(() => audit.filter(a => {
    const day = dateInTz(a.at)
    const s = q.trim().toLowerCase()
    return (!actor || a.actorId === actor) && (!action || a.action.startsWith(action + '.')) && day >= range.from && day <= range.to && (!s || a.entity.label.toLowerCase().includes(s) || a.detail.toLowerCase().includes(s) || a.action.includes(s))
  }), [audit, actor, action, range, q])
  const exportCsv = () => {
    const lines = [['Time (UTC)', 'Actor', 'Action', 'Record', 'Detail'], ...rows.map(a => [a.at, core.userName(a.actorId), a.action, a.entity.label, a.detail])]
    download(`audit-${today()}.csv`, lines.map(r => r.map(v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v).join(',')).join('\n'))
    toast('Audit history exported')
  }
  const cols: Column<AuditLog>[] = [
    { key: 'at', header: 'Time', sort: a => a.at, render: a => <span className="small tnum" title={fmtDateTime(a.at)}>{relTime(a.at)}</span> },
    { key: 'actor', header: 'Actor', sort: a => core.userName(a.actorId), render: a => <span className="row">{a.actorId === 'system' ? <span className="avatar" title="Sahra Command"><Icon name="bolt" size={12} /></span> : <UserAvatar id={a.actorId} />}<span className="small">{core.userName(a.actorId)}</span></span> },
    { key: 'action', header: 'Action', sort: a => a.action, render: a => <code>{a.action}</code> },
    { key: 'entity', header: 'Record', render: a => <span className="small"><span className="faint">{a.entity.type}</span> · {a.entity.label}</span> },
    { key: 'detail', header: 'Detail', render: a => <span className="small muted ellipsis" style={{ display: 'block', maxWidth: 280 }} title={a.detail}>{a.detail || '—'}</span> },
  ]
  return <>
    <SectionHead title="Audit history" sub="Who did what, and when. Entries cannot be edited. Production keeps this log on the server for the retention period set below." actions={<Btn size="sm" icon="download" onClick={exportCsv}>Export CSV</Btn>} />
    <div className="filters">
      <select className="select sm" style={{ width: 'auto' }} value={actor} onChange={e => setActor(e.target.value)} aria-label="Actor"><option value="">Everyone</option><option value="system">Sahra Command (system)</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
      <select className="select sm" style={{ width: 'auto' }} value={action} onChange={e => setAction(e.target.value)} aria-label="Action"><option value="">All actions</option>{actions.map(a => <option key={a} value={a}>{a}</option>)}</select>
      <DateRange value={range} onChange={setRange} />
      <SearchInput value={q} onChange={setQ} placeholder="Search records and details" className="grow" />
    </div>
    <DataTable rows={rows} columns={cols} rowKey={a => a.id} initialSort={{ key: 'at', dir: -1 }} pageSize={25} footerNote={`${rows.length} of ${audit.length} entries`}
      mobileCard={a => <><div className="row"><code>{a.action}</code><span className="xs faint end">{relTime(a.at)}</span></div><div className="small mt4">{a.entity.label}</div><div className="kv"><span>{core.userName(a.actorId)}</span>{a.detail && <span>{a.detail}</span>}</div></>} />
  </>
}

// ------------------------------------------------------------ data retention
type Ret = Settings['retention']
const RET: { key: keyof Ret; label: string; unit: 'months' | 'days'; min: number; max: number; why: string }[] = [
  { key: 'applicationsMonths', label: 'Declined and withdrawn applications', unit: 'months', min: 6, max: 84, why: 'Kept so a returning applicant’s history is available, then deleted. Accepted applications stay with the participant record.' },
  { key: 'partialSubmissionsDays', label: 'Unfinished form submissions', unit: 'days', min: 7, max: 180, why: 'Partial answers help a coordinator follow up gently. They are deleted automatically after this period.' },
  { key: 'auditMonths', label: 'Audit history', unit: 'months', min: 12, max: 120, why: 'Long enough to answer questions about exports, permission changes and decisions.' },
  { key: 'inactiveContactsMonths', label: 'Inactive contacts', unit: 'months', min: 12, max: 120, why: 'Contacts with no activity and no consent are flagged for review, never deleted without a person deciding.' },
]
export function RetentionSection() {
  const ret = useDB(d => d.settings.retention)
  const can = useCanManage()
  const [f, setF] = useState<Ret>(ret)
  useEffect(() => { setF(ret) }, [ret])
  const labels = Object.fromEntries(RET.map(r => [r.key, r.label])) as Partial<Record<keyof Ret, string>>
  const changed = changedKeys(ret, f, labels)
  const invalid = RET.some(r => !(f[r.key] >= r.min && f[r.key] <= r.max))
  return <>
    <SectionHead title="Data retention" sub="How long records are kept before they are deleted or reviewed. The demonstration records the policy; production runs the clean-up as a scheduled server job." />
    {!can && <ReadOnlyNote />}
    <Panel tight footer={<div className="row"><span className="small faint grow">{changed.length ? `Unsaved: ${changed.join(', ')}` : 'All changes saved'}</span><Btn disabled={!changed.length} onClick={() => setF(ret)}>Discard</Btn><Btn variant="primary" perm="settings.manage" disabled={!changed.length || invalid} onClick={() => attempt(() => writeSettings('Data retention', RET.filter(r => f[r.key] !== ret[r.key]).map(r => `${r.label}: ${ret[r.key]} → ${f[r.key]} ${r.unit}`).join('; '), s => { s.retention = { ...f } }), 'Retention policy saved')}>Save</Btn></div>}>
      <div className="divide">{RET.map(r => { const v = f[r.key]; const bad = !(v >= r.min && v <= r.max); return <div key={r.key} className="list-row" style={{ alignItems: 'flex-start', padding: '12px 14px' }}>
        <div className="grow" style={{ minWidth: 0 }}><div className="strong small">{r.label}</div><div className="xs faint mt4" style={{ maxWidth: 520 }}>{r.why}</div></div>
        <Field error={bad ? `${r.min}–${r.max}` : undefined}><div className="row gap4"><input type="number" className="input sm" style={{ width: 80 }} min={r.min} max={r.max} value={Number.isFinite(v) ? v : ''} disabled={!can} onChange={e => setF({ ...f, [r.key]: Number(e.target.value) })} aria-label={r.label} /><span className="small faint" style={{ width: 48 }}>{r.unit}</span></div></Field>
      </div> })}</div>
    </Panel>
    <div className="mt12"><Callout icon="shield">Health, passport, ID and emergency-contact data are never stored in Command. In production they live in a restricted secure workflow with its own, shorter retention.</Callout></div>
  </>
}

// ------------------------------------------------------------ demonstration
export function DemoSection() {
  const s = useDB(d => d.settings)
  const canReset = useDB(() => core.can('demo.reset'))
  const reset = async () => {
    if (!core.can('demo.reset')) { toast('Your role can\'t do this (needs demo.reset).', { tone: 'bad' }); return }
    if (!await confirm({ title: 'Reset all demo data?', body: 'Every change made in this browser (records, tasks, automations, settings) is replaced with the original fictional data. This cannot be undone.', confirmLabel: 'Reset demo data', danger: true })) return
    resetDemo()
    toast('Demo data reset to the original story')
  }
  return <>
    <SectionHead title="Demonstration" sub="Sahra Command is a working demonstration built for Sahra & Soul. It behaves like the real product, with fictional data and simulated integrations." />
    <div className="grid g2">
      <Panel title="What is real">
        <ul className="col gap8 small" style={{ margin: 0, paddingLeft: 18 }}>
          <li>Public facts verified on sahraandsoul.com on Dec 29, 2026, marked <span className="verified"><Icon name="checkCircle" />Verified</span> where they appear.</li>
          <li>The founder's name and the four divisions.</li>
          <li>The product's behaviour: permissions, automations, currency rules and audit history work as they would in production.</li>
        </ul>
      </Panel>
      <Panel title="What is simulated">
        <ul className="col gap8 small" style={{ margin: 0, paddingLeft: 18 }}>
          <li>Every contact, application, participant and team member other than the founder is fictional.</li>
          <li>Payments are simulated. No money moves and no card is charged.</li>
          <li>Emails are previews and are never sent. Website publishing needs the approved integration.</li>
          <li>Data lives only in this browser's local storage.</li>
        </ul>
      </Panel>
    </div>
    <Panel title="Reset demo data" className="mt16" footer={<div className="row"><span className="xs faint grow">{canReset ? 'Restores the original fictional story.' : 'Needs demo.reset.'}</span><Btn variant="danger" icon="refresh" disabled={!canReset} onClick={reset}>Reset demo data</Btn></div>}>
      <div className="row wrap gap16 small"><span><span className="faint">Seeded</span> {fmtDateTime(s.demoSeededAt)}</span><span><span className="faint">Data version</span> {s.demoVersion}</span><Badge tone="gold" plain>Fictional data</Badge></div>
    </Panel>
    <div className="row mt16 gap12"><A to="/docs" className="small"><span className="row gap4"><Icon name="book" size={14} />Read the documentation</span></A><A to="/docs/simulated" className="small"><span className="row gap4"><Icon name="info" size={14} />What's simulated, in detail</span></A></div>
  </>
}
