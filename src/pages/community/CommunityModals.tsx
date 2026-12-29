// Modals used by the Community page: import, merge, tag, save view.
import { useMemo, useRef, useState } from 'react'
import type { Contact, SegmentRule } from '@/data/types'
import { useDB } from '@/data/db'
import { contacts as contactsSvc, core } from '@/services'
import { Modal, Btn, Field, Callout, Badge, attempt, confirm, Switch, toast } from '@/ui/kit'
import { fmtDate, dateInTz, fullName, plural } from '@/lib/format'
import { uid } from '@/lib/ids'
import { DivDots, ConsentBadge, sourceLabel, linkedCounts, allTags, type Filters } from './helpers'

// ------------------------------------------------------------ Import
const SAMPLE = `First name,Last name,Email,City,State
Maryam,Chowdhury,maryam.chowdhury@example.com,Fairfax,VA
Ruqayyah,Ali,ruqayyah.ali@example.com,Silver Spring,MD
Layla,Rahman,layla.rahman@example.com,Falls Church,VA
Imaan,,not-an-email,Reston,VA
Safiya,Noor,safiya.noor@example.com,Washington,DC`

export function ImportModal({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [skipDup, setSkipDup] = useState(true)
  const fileRef = useRef<HTMLInputElement>(null)
  const rows = useMemo(() => { if (!text.trim()) return []; try { return contactsSvc.previewImport(text) } catch { return [] } }, [text])
  const valid = rows.filter(r => r.valid), dups = valid.filter(r => r.duplicates.length), invalid = rows.filter(r => !r.valid)
  const willImport = valid.filter(r => !skipDup || !r.duplicates.length).length
  const onFile = (f?: File) => { if (!f) return; setFileName(f.name); const rd = new FileReader(); rd.onload = () => setText(String(rd.result ?? '')); rd.readAsText(f) }
  const run = () => {
    const n = attempt(() => contactsSvc.confirmImport(rows, skipDup), (k: number) => `${plural(k, 'contact')} imported without marketing consent`)
    if (n !== undefined) onClose()
  }
  return <Modal open onClose={onClose} size="wide" title="Import contacts" sub="CSV with a header row: First name, Last name, Email, City, State"
    footer={<><span className="small muted grow">{rows.length ? `${willImport} of ${rows.length} rows will be imported` : 'Nothing is written until you confirm.'}</span><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="contacts.import" disabled={!willImport} onClick={run}>Import {willImport || ''}</Btn></>}>
    <div className="col gap12">
      <Callout tone="info"><strong>Imported contacts get no marketing consent.</strong> A spreadsheet doesn't prove someone agreed to marketing email, so imported people only receive transactional messages until they opt in themselves (for example through the newsletter form).</Callout>
      <div className="row wrap">
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={e => onFile(e.target.files?.[0])} />
        <Btn size="sm" icon="upload" onClick={() => fileRef.current?.click()}>Choose CSV file</Btn>
        <Btn size="sm" variant="ghost" icon="file" onClick={() => { setText(SAMPLE); setFileName('sample-demo.csv') }}>Use sample data</Btn>
        {fileName && <span className="xs faint">{fileName}</span>}
        {text && <Btn size="sm" variant="ghost" className="end" onClick={() => { setText(''); setFileName('') }}>Clear</Btn>}
      </div>
      <Field label="Or paste CSV"><textarea className="textarea mono" style={{ minHeight: 110 }} value={text} onChange={e => { setText(e.target.value); setFileName('') }} placeholder={'First name,Last name,Email,City,State\nMaryam,Chowdhury,maryam@example.com,Fairfax,VA'} /></Field>
      {rows.length > 0 && <>
        <div className="row wrap gap12 small">
          <Badge tone="ok">{valid.length} valid</Badge>
          {dups.length > 0 && <Badge tone="warn">{dups.length} possible duplicates</Badge>}
          {invalid.length > 0 && <Badge tone="bad">{invalid.length} need fixing</Badge>}
          <span className="end"><Switch checked={skipDup} onChange={setSkipDup} label="Skip possible duplicates" /></span>
        </div>
        <div className="tbl-wrap"><div className="tbl-scroll" style={{ maxHeight: 280, overflowY: 'auto' }}><table className="tbl" style={{ fontSize: 12.5 }}>
          <thead><tr><th>Name</th><th>Email</th><th>City</th><th>Check</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>
            <td>{`${r.firstName} ${r.lastName}`.trim() || <span className="faint">Missing</span>}</td>
            <td className="ellipsis">{r.email || <span className="faint">Missing</span>}</td>
            <td>{r.city}{r.region ? `, ${r.region}` : ''}</td>
            <td>{!r.valid ? <Badge tone="bad">{!r.firstName ? 'First name missing' : 'Invalid email'}</Badge> : r.duplicates.length ? <Badge tone="warn" title={r.duplicates.map(x => `${fullName(x)} (${x.email})`).join(', ')}>Matches {fullName(r.duplicates[0])}{skipDup ? ' · skipped' : ''}</Badge> : <Badge tone="ok">Ready</Badge>}</td>
          </tr>)}</tbody>
        </table></div></div>
        <p className="xs faint">Imported records are tagged "imported", added to Sahra &amp; Soul, owned by you, and logged in the audit trail. Duplicates you import anyway can be merged later from Possible duplicates.</p>
      </>}
    </div>
  </Modal>
}

// ------------------------------------------------------------ Merge
export function MergeModal({ group, onClose }: { group: Contact[]; onClose: () => void }) {
  const [keep, setKeep] = useState(() => [...group].sort((a, b) => (b.consent.marketingEmail ? 1 : 0) - (a.consent.marketingEmail ? 1 : 0) || a.createdAt.localeCompare(b.createdAt))[0].id)
  const counts = useDB(d => Object.fromEntries(group.map(c => [c.id, linkedCounts(d, c.id)])), [group])
  const users = useDB(d => d.users)
  const others = group.filter(c => c.id !== keep)
  const kept = group.find(c => c.id === keep)!
  const sum = (id: string) => Object.values(counts[id] ?? {}).reduce((a, b) => a + b, 0)
  const rows: [string, (c: Contact) => React.ReactNode][] = [
    ['Email', c => c.email], ['Phone', c => c.phone ?? '—'], ['City', c => `${c.city}${c.region ? `, ${c.region}` : ''}`],
    ['Divisions', c => <DivDots ids={c.divisions} />], ['Tags', c => c.tags.length ? c.tags.join(', ') : '—'],
    ['Source', c => sourceLabel(c.source)], ['Owner', c => users.find(u => u.id === c.ownerId)?.name ?? '—'],
    ['Marketing email', c => <ConsentBadge c={c} />], ['Newsletter', c => c.newsletter ? 'Yes' : 'No'],
    ['Created', c => fmtDate(dateInTz(c.createdAt), { year: true })],
    ['Linked records', c => { const k = counts[c.id]; if (!k) return '—'; const parts = Object.entries(k).filter(([, v]) => v).map(([n, v]) => `${v} ${n}`); return parts.length ? parts.join(', ') : 'None' }],
  ]
  const run = async () => {
    const ok = await confirm({ title: `Merge into ${fullName(kept)}?`, confirmLabel: 'Merge records', body: <>{plural(others.length, 'record')} ({others.map(o => o.email).join(', ')}) will be archived. Applications, payments, messages, notes and every other linked record move to <strong>{kept.email}</strong>. Tags and division interests are combined. The kept record's consent stays as it is, because consent can't be assumed from a duplicate.</> })
    if (!ok) return
    const r = attempt(() => { others.forEach(o => contactsSvc.mergeContacts(keep, o.id)); return others.length }, `Merged into ${fullName(kept)}`)
    if (r !== undefined) onClose()
  }
  return <Modal open onClose={onClose} size="wide" title="Compare and merge" sub="Choose the record to keep. Everything else moves onto it."
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="contacts.write" onClick={run}>Merge into {kept.firstName}'s record</Btn></>}>
    <div className="tbl-wrap"><div className="tbl-scroll"><table className="tbl" style={{ fontSize: 12.5 }}>
      <thead><tr><th style={{ width: 120 }} />{group.map(c => <th key={c.id}><label className="check" style={{ color: 'var(--text)' }}><input type="radio" name="keep" checked={keep === c.id} onChange={() => setKeep(c.id)} />Keep {fullName(c)}</label></th>)}</tr></thead>
      <tbody>{rows.map(([label, fn]) => <tr key={label}><td className="faint">{label}</td>{group.map(c => <td key={c.id} style={{ background: keep === c.id ? 'color-mix(in srgb, var(--olive-soft) 60%, transparent)' : undefined, whiteSpace: 'normal', height: 'auto', padding: '8px 12px' }}>{fn(c)}</td>)}</tr>)}</tbody>
    </table></div></div>
    <p className="xs faint mt8">Suggested: the record with recorded consent or the oldest history ({sum(keep)} linked records on the selected one). Merging is logged in the audit trail and can't be undone here. Reset the demo to start over.</p>
  </Modal>
}

// ------------------------------------------------------------ Tag
export function TagModal({ ids, mode, onClose }: { ids: string[]; mode: 'add' | 'remove'; onClose: () => void }) {
  const tags = useDB(d => mode === 'add' ? allTags(d) : [...new Set(d.contacts.filter(c => ids.includes(c.id)).flatMap(c => c.tags))].sort(), [ids, mode])
  const [tag, setTag] = useState('')
  const clean = tag.trim().toLowerCase()
  const run = (t = clean) => { if (!t) return; if (attempt(() => contactsSvc.tagContacts(ids, t, mode === 'add'), `${mode === 'add' ? 'Added' : 'Removed'} "${t}" ${mode === 'add' ? 'to' : 'from'} ${plural(ids.length, 'contact')}`) !== undefined || true) onClose() }
  return <Modal open onClose={onClose} title={mode === 'add' ? `Add a tag to ${plural(ids.length, 'contact')}` : `Remove a tag from ${plural(ids.length, 'contact')}`}
    footer={mode === 'add' ? <><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="contacts.write" disabled={!clean} onClick={() => run()}>Add tag</Btn></> : <Btn onClick={onClose}>Close</Btn>}>
    {mode === 'add' && <Field label="Tag" hint="Use a new tag or pick an existing one. Tags are lower case."><input className="input" value={tag} onChange={e => setTag(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') run() }} placeholder="e.g. hiking group" data-autofocus /></Field>}
    <div className={mode === 'add' ? 'mt12' : ''}>
      {mode === 'add' && <div className="label mb8">Existing tags</div>}
      <div className="row wrap gap4">{tags.filter(t => !clean || t.includes(clean)).map(t => <button key={t} className="chip" onClick={() => run(t)}>{mode === 'remove' && '× '}{t}</button>)}{!tags.length && <span className="faint small">The selected contacts have no tags.</span>}</div>
    </div>
  </Modal>
}

// ------------------------------------------------------------ Save view
const DIV_OK = new Set(['division', 'tag', 'member', 'newsletter', 'source'])
function toRules(f: Filters): SegmentRule[] | null {
  const rules: SegmentRule[] = []
  for (const [k, v] of Object.entries(f)) {
    if (!v || k === 'status') continue
    if (k === 'consent') { if (v !== 'yes') return null; rules.push({ field: 'consent', op: 'is', value: 'marketingEmail' }); continue }
    if (k === 'region') { if (v !== 'DMV') return null; rules.push({ field: 'city', op: 'is', value: 'DMV' }); continue }
    if (!DIV_OK.has(k)) return null
    if (k === 'division') rules.push({ field: 'division', op: 'includes', value: v })
    if (k === 'tag') rules.push({ field: 'tag', op: 'includes', value: v })
    if (k === 'member') rules.push({ field: 'communityMember', op: 'is', value: v === 'yes' ? 'true' : 'false' })
    if (k === 'newsletter') rules.push({ field: 'newsletter', op: 'is', value: v === 'yes' ? 'true' : 'false' })
    if (k === 'source') rules.push({ field: 'source', op: 'is', value: v })
  }
  return rules.length ? rules : null
}
export function SaveViewModal({ filters, count, onSave, onClose }: { filters: Filters; count: number; onSave: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [asSegment, setAsSegment] = useState(false)
  const rules = toRules(filters)
  const canSeg = core.can('marketing.write')
  const save = () => {
    const n = name.trim(); if (!n) return
    onSave(n)
    if (asSegment && rules) {
      if (!rules.some(r => r.field === 'consent')) rules.push({ field: 'consent', op: 'is', value: 'marketingEmail' })
      attempt(() => contactsSvc.saveSegment({ id: uid('seg'), name: n, description: 'Saved from Community filters.', rules, match: 'all', createdAt: new Date().toISOString() }), 'Also saved as a marketing segment')
    } else toast(`View "${n}" saved`)
    onClose()
  }
  const summary = Object.entries(filters).filter(([k, v]) => v && k !== 'status').map(([k, v]) => `${k}: ${v}`)
  return <Modal open onClose={onClose} title="Save view" sub={`${plural(count, 'contact')} match right now. The view keeps the filters, not the list.`}
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" disabled={!name.trim()} onClick={save}>Save view</Btn></>}>
    <div className="col gap12">
      <Field label="Name"><input className="input" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save() }} placeholder="e.g. Strength members in Maryland" data-autofocus /></Field>
      <div className="row wrap gap4">{summary.length ? summary.map(s => <span key={s} className="chip">{s}</span>) : <span className="faint small">No filters applied: this view shows everyone.</span>}</div>
      <div className="col gap4">
        <label className="check" style={{ opacity: rules && canSeg ? 1 : .55 }}><input type="checkbox" disabled={!rules || !canSeg} checked={asSegment && !!rules} onChange={e => setAsSegment(e.target.checked)} />Also save as a marketing segment</label>
        <span className="xs faint">{!canSeg ? 'Your role can\'t create marketing segments (needs marketing.write).' : !rules ? 'Segments support division, tag, source, member, newsletter, DMV region and consented filters.' : 'Segments always require marketing email consent, so the audience may be smaller than this list.'}</span>
      </div>
    </div>
  </Modal>
}

