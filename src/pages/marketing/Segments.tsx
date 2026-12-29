import { useEffect, useState } from 'react'
import type { Segment, SegmentRule } from '@/data/types'
import { useDB } from '@/data/db'
import { contacts as contactsSvc } from '@/services'
import { Btn, DataTable, Panel, Field, Empty, Callout, Badge, Seg, attempt, confirm } from '@/ui/kit'
import { ContactLink } from '@/ui/records'
import { fullName, plural } from '@/lib/format'
import { setQuery } from '@/lib/router'
import { uid } from '@/lib/ids'
import { clone, RULE_FIELDS, OPS, ruleValues, describeRule, type RuleField } from './shared'

export default function Segments({ query }: { query: URLSearchParams }) {
  const sel = query.get('segment')
  const rows = useDB(d => d.segments.map(s => {
    const members = contactsSvc.segmentMembers(s, d)
    return { s, members: members.length, eligible: members.filter(c => c.consent.marketingEmail && !c.consent.unsubscribed).length, campaigns: d.campaigns.filter(c => c.segmentId === s.id).length }
  }))
  return <div className="grid g-main-l" style={{ alignItems: 'start' }}>
    <Panel title="Segments" sub="Counts update live as contacts change" tight actions={<Btn size="xs" icon="plus" perm="marketing.write" onClick={() => setQuery({ segment: 'new' })}>New segment</Btn>}>
      <DataTable rows={rows} rowKey={r => r.s.id} onRowClick={r => setQuery({ segment: r.s.id })} pageSize={50}
        columns={[
          { key: 'name', header: 'Segment', sort: r => r.s.name, render: r => <div style={{ minWidth: 0 }}><div className="strong ellipsis" style={{ color: r.s.id === sel ? 'var(--rust)' : undefined }}>{r.s.name}</div><div className="xs faint ellipsis">{r.s.description}</div></div> },
          { key: 'members', header: 'Members', num: true, sort: r => r.members, render: r => <span className="tnum">{r.members}</span> },
          { key: 'eligible', header: 'Email eligible', num: true, sort: r => r.eligible, render: r => <span className="tnum">{r.eligible}</span> },
          { key: 'used', header: 'Campaigns', num: true, render: r => <span className="tnum faint">{r.campaigns}</span> },
        ]}
        mobileCard={r => <><div className="row between"><span className="strong">{r.s.name}</span><span className="tnum small">{r.members}</span></div><div className="xs faint">{r.eligible} email eligible</div></>} />
    </Panel>
    {sel ? <SegmentBuilder key={sel} id={sel} /> : <Panel title="Rule builder"><Empty icon="filter" title="Choose a segment" body="Open a segment to edit its rules, or create a new one. Matching contacts appear as you build." /></Panel>}
  </div>
}

function SegmentBuilder({ id }: { id: string }) {
  const stored = useDB(d => d.segments.find(s => s.id === id), [id])
  const [draft, setDraft] = useState<Segment>(() => stored ? clone(stored) : { id: uid('seg'), name: '', description: '', rules: [{ field: 'consent', op: 'is', value: 'marketingEmail' }], match: 'all', createdAt: new Date().toISOString() })
  useEffect(() => { if (stored) setDraft(clone(stored)) }, [stored?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const isNew = !stored
  const d = useDB(db => db)
  const members = useDB(db => contactsSvc.segmentMembers(draft, db), [draft])
  const eligible = members.filter(c => c.consent.marketingEmail && !c.consent.unsubscribed)
  const dirty = isNew || JSON.stringify(stored) !== JSON.stringify(draft)
  const setRule = (i: number, p: Partial<SegmentRule>) => setDraft({ ...draft, rules: draft.rules.map((r, k) => k === i ? { ...r, ...p } : r) })
  const changeField = (i: number, field: RuleField) => { const vals = ruleValues(field, d); setRule(i, { field, value: vals[0]?.id ?? '', op: field === 'tag' || field === 'division' ? 'includes' : 'is' }) }
  const addRule = () => setDraft({ ...draft, rules: [...draft.rules, { field: 'division', op: 'includes', value: 'soul' }] })
  const save = () => {
    if (!draft.name.trim()) return
    if (attempt(() => { contactsSvc.saveSegment(clone({ ...draft, name: draft.name.trim() })); return true }, isNew ? 'Segment created' : 'Segment saved') && isNew) setQuery({ segment: draft.id })
  }
  const hasConsentRule = draft.rules.some(r => r.field === 'consent' && r.value === 'marketingEmail' && r.op !== 'is-not')
  return <div className="col gap16">
    <Panel title={isNew ? 'New segment' : 'Rule builder'} actions={<>
      {dirty && !isNew && <Btn size="xs" variant="ghost" onClick={() => stored && setDraft(clone(stored))}>Discard</Btn>}
      <Btn size="xs" variant="ghost" icon="x" title="Close" onClick={async () => { if (dirty && draft.name && !await confirm({ title: 'Discard changes?', body: 'Your rule changes have not been saved.', confirmLabel: 'Discard', danger: true })) return; setQuery({ segment: undefined }) }} />
    </>} footer={<div className="row"><span className="small muted">{plural(members.length, 'match', 'matches')} · {eligible.length} can receive marketing email</span><Btn size="sm" variant="primary" icon="check" className="end" perm="marketing.write" disabled={!dirty || !draft.name.trim() || !draft.rules.length} onClick={save}>{isNew ? 'Create segment' : 'Save'}</Btn></div>}>
      <div className="form-grid">
        <Field label="Name" error={!draft.name.trim() && !isNew ? 'Required' : undefined}><input className="input" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Fajr regulars in Fairfax" autoFocus={isNew} /></Field>
        <Field label="Description"><input className="input" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} placeholder="Who is this for?" /></Field>
      </div>
      <div className="row mt16 mb8"><span className="small">Contacts matching</span><Seg label="Match" value={draft.match} onChange={v => setDraft({ ...draft, match: v })} options={[{ id: 'all', label: 'all rules' }, { id: 'any', label: 'any rule' }]} /></div>
      <div className="col gap8">{draft.rules.map((r, i) => {
        const vals = ruleValues(r.field, d)
        return <div key={i} className="row wrap gap4" style={{ padding: 8, border: '1px solid var(--line)', borderRadius: 8 }}>
          {i > 0 && <Badge plain>{draft.match === 'all' ? 'and' : 'or'}</Badge>}
          <select className="select sm" style={{ width: 170 }} value={r.field} onChange={e => changeField(i, e.target.value as RuleField)} aria-label="Field">{RULE_FIELDS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}</select>
          <select className="select sm" style={{ width: 96 }} value={r.op} onChange={e => setRule(i, { op: e.target.value as SegmentRule['op'] })} aria-label="Operator">{OPS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
          {r.field !== 'hasActivePass' && <select className="select sm grow" style={{ minWidth: 140 }} value={r.value} onChange={e => setRule(i, { value: e.target.value })} aria-label="Value">{!vals.some(v => v.id === r.value) && <option value={r.value}>{r.value || 'Choose'}</option>}{vals.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}</select>}
          <Btn size="xs" variant="ghost" icon="trash" title="Remove rule" className="end" onClick={() => setDraft({ ...draft, rules: draft.rules.filter((_, k) => k !== i) })} />
        </div>
      })}</div>
      <Btn size="sm" variant="ghost" icon="plus" className="mt8" onClick={addRule}>Add rule</Btn>
      {!hasConsentRule && <div className="mt12"><Callout tone="info">This segment has no marketing-consent rule. That is fine for planning and transactional email; marketing email still excludes anyone without consent automatically.</Callout></div>}
      {draft.rules.length > 0 && <div className="xs faint mt12">{draft.rules.map(r => describeRule(r, d)).join(draft.match === 'all' ? ' and ' : ' or ')}</div>}
    </Panel>
    <Panel title="Live preview" sub="Active contacts only. Fictional people." tight>
      <DataTable rows={members} rowKey={c => c.id} pageSize={8} dense
        empty={<Empty icon="people" title="No one matches" body="Loosen a rule or switch to match any rule." />}
        columns={[
          { key: 'n', header: 'Contact', sort: c => fullName(c), render: c => <ContactLink id={c.id} sub={c.email} /> },
          { key: 'city', header: 'City', sort: c => c.city, render: c => <span className="small">{c.city}{c.region ? `, ${c.region}` : ''}</span> },
          { key: 'consent', header: 'Marketing email', render: c => c.consent.unsubscribed ? <Badge tone="bad">Unsubscribed</Badge> : c.consent.marketingEmail ? <Badge tone="ok">Consented</Badge> : <Badge>No consent</Badge> },
        ]}
        mobileCard={c => <div className="row between"><span className="strong">{fullName(c)}</span><span className="xs faint">{c.consent.marketingEmail && !c.consent.unsubscribed ? 'Consented' : 'No consent'}</span></div>} />
    </Panel>
  </div>
}
