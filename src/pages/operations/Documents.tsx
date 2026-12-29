import { useMemo, useState } from 'react'
import type { DocumentFile, DivisionId } from '@/data/types'
import { Btn, Modal, Field, SearchInput, Badge, DivTag, UserAvatar, Empty, Callout, attempt, toast, DataTable, type Column, Panel, KV, type Tone } from '@/ui/kit'
import { ExperienceLink } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { useDB, getDB } from '@/data/db'
import { core, workspace } from '@/services'
import { setQuery } from '@/lib/router'
import { useScope, inScope } from '@/shell/division'
import { relTime, fmtDate, dateInTz, cx } from '@/lib/format'
import { uid } from '@/lib/ids'
import { DIVISIONS, fmtSize } from './shared'

export const FOLDERS = ['Retreat brochures', 'Marketing assets', 'Brand assets', 'Operational templates', 'Educational resources', 'Event materials', 'Participant-facing instructions']
const PERM: Record<DocumentFile['permission'], { label: string; tone: Tone; icon: string; hint: string }> = {
  team: { label: 'Team', tone: 'neutral', icon: 'people', hint: 'Everyone on the team can open it.' },
  restricted: { label: 'Restricted', tone: 'bad', icon: 'lock', hint: 'Only roles with restricted participant access can open it.' },
  'participant-facing': { label: 'Participant-facing', tone: 'info', icon: 'user', hint: 'Approved to share with accepted participants.' },
  public: { label: 'Public', tone: 'ok', icon: 'globe', hint: 'Approved for public use, such as posters.' },
}
const KIND_ICON: Record<DocumentFile['kind'], string> = { image: 'image', pdf: 'file', doc: 'file', sheet: 'grid', template: 'layers', video: 'play' }
const ext = (n: string) => (n.split('.').pop() ?? '').toUpperCase()
const size = (d: DocumentFile) => d.versions.at(-1)?.size ?? 0

export function PermBadge({ p }: { p: DocumentFile['permission'] }) { const x = PERM[p]; return <Badge tone={x.tone} title={x.hint}>{x.label}</Badge> }

export function DocumentsTab({ docId }: { docId?: string }) {
  const { scope } = useScope()
  const [folder, setFolder] = useState<string>('')
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('')
  const [upload, setUpload] = useState(false)
  const canRestricted = useDB(() => core.can('participants.restricted'))
  const all = useDB(d => d.documents.filter(x => !x.division || inScope(scope, x.division)), [scope])
  const tags = useMemo(() => [...new Set(all.flatMap(d => d.tags))].sort(), [all])
  const rows = useMemo(() => { const s = q.trim().toLowerCase(); return all.filter(d => (!folder || d.folder === folder) && (!tag || d.tags.includes(tag)) && (!s || d.name.toLowerCase().includes(s) || d.description.toLowerCase().includes(s) || d.tags.some(t => t.includes(s)))) }, [all, folder, tag, q])
  const sel = all.find(d => d.id === docId)
  const cols: Column<DocumentFile>[] = [
    { key: 'name', header: 'Name', sort: d => d.name.toLowerCase(), render: d => { const locked = d.permission === 'restricted' && !canRestricted; return <div className="row" style={{ minWidth: 0 }}><span className={cx('thumb', `t-${d.tone}`)} style={{ width: 30, height: 30, flex: 'none' }}><Icon name={locked ? 'lock' : KIND_ICON[d.kind]} size={14} style={{ color: 'rgba(250,245,236,.85)' }} /></span><div style={{ minWidth: 0 }}><div className="strong ellipsis">{d.name}</div><div className="xs faint ellipsis">{d.folder}{d.tags.length ? ` · ${d.tags.join(', ')}` : ''}</div></div></div> } },
    { key: 'perm', header: 'Access', render: d => <PermBadge p={d.permission} /> },
    { key: 'div', header: 'Division', render: d => d.division ? <DivTag id={d.division} short /> : <span className="faint small">Organisation</span> },
    { key: 'size', header: 'Size', num: true, sort: size, render: d => <span className="small tnum">{fmtSize(size(d))}</span> },
    { key: 'v', header: 'Ver.', num: true, render: d => <span className="small tnum faint">v{d.versions.length}</span> },
    { key: 'updated', header: 'Updated', sort: d => d.updatedAt, render: d => <span className="small" title={new Date(d.updatedAt).toLocaleString()}>{relTime(d.updatedAt)}</span> },
    { key: 'owner', header: 'Owner', render: d => <UserAvatar id={d.ownerId} /> },
  ]
  const count = (f: string) => all.filter(d => d.folder === f).length
  return <div className="col gap12">
    <Callout icon="shield">The library holds brochures, templates and approved materials. Sensitive participant records (passports, health, IDs, emergency contacts) never live here; in production they go through a restricted secure workflow.</Callout>
    <div className="ops-docs">
      <nav className="panel ops-folders" style={{ padding: 6 }} aria-label="Folders">
        <button aria-current={!folder} onClick={() => setFolder('')}><Icon name="layers" size={15} />All documents<span className="c">{all.length}</span></button>
        <div className="eyebrow" style={{ padding: '10px 10px 4px' }}>Folders</div>
        {FOLDERS.map(f => <button key={f} aria-current={folder === f} onClick={() => setFolder(f)}><Icon name="folder" size={15} /><span className="ellipsis">{f}</span><span className="c">{count(f)}</span></button>)}
        {tags.length > 0 && <><div className="eyebrow" style={{ padding: '12px 10px 6px' }}>Tags</div><div className="row wrap gap4" style={{ padding: '0 8px 8px' }}>{tags.map(t => <button key={t} className="chip" aria-pressed={tag === t} onClick={() => setTag(tag === t ? '' : t)}>{t}</button>)}</div></>}
      </nav>
      <div className="col gap12" style={{ minWidth: 0 }}>
        <div className="row wrap"><SearchInput value={q} onChange={setQ} placeholder="Search name, description or tag" className="grow" /><Btn icon="upload" variant="primary" onClick={() => setUpload(true)}>Upload</Btn></div>
        <DataTable rows={rows} columns={cols} rowKey={d => d.id} onRowClick={d => setQuery({ doc: d.id })} initialSort={{ key: 'updated', dir: -1 }} pageSize={20}
          empty={<Empty icon="folder" title={folder ? `Nothing in ${folder} yet` : 'No documents match'} body="Upload records the file's details. Files themselves would go to secure storage." />}
          mobileCard={d => <><div className="strong">{d.name}</div><div className="kv"><PermBadge p={d.permission} /><span>{fmtSize(size(d))}</span><span>{relTime(d.updatedAt)}</span></div></>} />
      </div>
      <div className="ops-prev">{sel ? <Preview doc={sel} locked={sel.permission === 'restricted' && !canRestricted} /> : <Panel><Empty icon="file" title="Select a document" body="Preview, details and version history appear here." /></Panel>}</div>
    </div>
    {upload && <UploadModal folder={folder} onClose={() => setUpload(false)} />}
  </div>
}

function Thumb({ doc, h = 170 }: { doc: DocumentFile; h?: number }) {
  const base = doc.name.replace(/\.[^.]+$/, '')
  return <div className={cx('thumb', `t-${doc.tone}`)} style={{ height: h, alignContent: 'center' }}>
    <div style={{ position: 'absolute', inset: 12, border: '1px solid rgba(250,245,236,.18)', borderRadius: 4 }} />
    <div style={{ display: 'grid', justifyItems: 'center', gap: 8, padding: 20 }}>
      <span style={{ fontSize: 9, letterSpacing: '.3em', opacity: .7 }}>Sahra &amp; Soul</span>
      <span style={{ fontSize: 13, lineHeight: 1.35, maxWidth: 220 }}>{base}</span>
      <i style={{ width: 28, height: 1, background: 'rgba(212,180,132,.8)' }} />
      <span style={{ fontSize: 9, opacity: .7 }}>{ext(doc.name)} · v{doc.versions.length}</span>
    </div>
  </div>
}

function Preview({ doc, locked }: { doc: DocumentFile; locked: boolean }) {
  const [verOpen, setVerOpen] = useState(false)
  const [note, setNote] = useState('')
  if (locked) return <Panel title={doc.name} actions={<Btn size="xs" variant="ghost" icon="x" title="Close preview" onClick={() => setQuery({ doc: undefined })} />}>
    <div className="col gap12" style={{ alignItems: 'center', textAlign: 'center', padding: '18px 0' }}><Icon name="lock" size={26} className="faint" /><div className="strong">Restricted document</div><div className="small muted">Your role can see that this file exists but not open it. Roles with restricted participant access (for example retreat coordinators) can.</div><PermBadge p={doc.permission} /></div>
  </Panel>
  return <Panel title={<span className="ellipsis" style={{ display: 'block' }}>{doc.name}</span>} actions={<Btn size="xs" variant="ghost" icon="x" title="Close preview" onClick={() => setQuery({ doc: undefined })} />}>
    <div className="col gap12">
      <Thumb doc={doc} />
      <div className="xs faint">Generated preview. No real file is stored in the demonstration.</div>
      <p className="small muted">{doc.description}</p>
      <KV items={[
        ['Access', <span className="col gap4" style={{ alignItems: 'flex-start' }}><PermBadge p={doc.permission} /><span className="xs faint">{PERM[doc.permission].hint}</span></span>],
        ['Folder', doc.folder],
        ['Type', `${ext(doc.name)} · ${doc.kind}`],
        ['Size', fmtSize(size(doc))],
        ['Owner', <span className="row"><UserAvatar id={doc.ownerId} />{core.userName(doc.ownerId)}</span>],
        ['Division', doc.division ? <DivTag id={doc.division} /> : 'Organisation'],
        ['Experience', <ExperienceLink id={doc.experienceId} />],
        ['Tags', doc.tags.length ? <div className="row wrap gap4">{doc.tags.map(t => <span key={t} className="chip">{t}</span>)}</div> : <span className="faint">None</span>],
        ['Updated', relTime(doc.updatedAt)],
      ]} />
      <div className="row"><Btn size="sm" icon="download" onClick={() => toast('Downloads need secure file storage (requires configuration).', { tone: 'info' })}>Download</Btn><Btn size="sm" icon="upload" onClick={() => setVerOpen(true)}>Upload new version (demo)</Btn></div>
      <div>
        <div className="section-title">Version history</div>
        <div className="tl">{[...doc.versions].reverse().map(v => <div key={v.v} className="tl-i" style={{ ['--dc' as string]: v.v === doc.versions.length ? 'var(--olive)' : 'var(--text-3)' }}>
          <div className="t"><span className="strong">v{v.v}</span> {v.note}{v.v === doc.versions.length && <span className="faint xs"> · current</span>}</div>
          <div className="m">{core.userName(v.by)} · {fmtDate(dateInTz(v.at))} · {fmtSize(v.size)}</div>
        </div>)}</div>
      </div>
    </div>
    <Modal open={verOpen} onClose={() => setVerOpen(false)} title="Upload new version (demo)" sub={doc.name} footer={<><Btn onClick={() => setVerOpen(false)}>Cancel</Btn><Btn variant="primary" onClick={() => { attempt(() => workspace.newVersion(doc.id, note.trim() || 'New version'), `Version ${doc.versions.length + 1} recorded`); setNote(''); setVerOpen(false) }}>Record version</Btn></>}>
      <div className="col gap12">
        <Field label="What changed" hint="Shown in the version history."><input className="input" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Updated dates and cover" data-autofocus /></Field>
        <Callout>In the demonstration only the version details are recorded. In production the file would be uploaded to secure storage and the previous version kept.</Callout>
      </div>
    </Modal>
  </Panel>
}

function UploadModal({ folder, onClose }: { folder: string; onClose: () => void }) {
  const exps = useDB(d => d.experiences.filter(e => e.status !== 'archived'))
  const [f, setF] = useState({ name: '', folder: folder || FOLDERS[0], kind: 'pdf' as DocumentFile['kind'], permission: 'team' as DocumentFile['permission'], division: '' as DivisionId | '', experienceId: '', tags: '', description: '' })
  const [over, setOver] = useState(false)
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p })
  const guessKind = (n: string): DocumentFile['kind'] => /\.(png|jpe?g|svg|webp|gif)$/i.test(n) ? 'image' : /\.(xlsx?|csv)$/i.test(n) ? 'sheet' : /\.(docx?|txt)$/i.test(n) ? 'doc' : /\.(mp4|mov)$/i.test(n) ? 'video' : /\.(fig|psd|ai)$/i.test(n) ? 'template' : 'pdf'
  const pickFile = (file?: File) => { if (!file) return; set({ name: file.name, kind: guessKind(file.name) }) }
  const sensitive = /passport|medical|health|visa scan|id card|emergency/i.test(f.name + ' ' + f.description)
  const save = () => {
    if (!f.name.trim() || sensitive) return
    const now = new Date().toISOString()
    const me = getDB().settings.currentUserId
    const doc: DocumentFile = { id: uid('doc'), name: f.name.trim(), folder: f.folder, kind: f.kind, division: f.division || undefined, experienceId: f.experienceId || undefined, tags: f.tags.split(',').map(s => s.trim().toLowerCase()).filter(Boolean), versions: [{ v: 1, at: now, by: me, note: 'Uploaded (details only)', size: 96 * 1024 + Math.floor(Math.random() * 900) * 1024 }], permission: f.permission, description: f.description.trim() || 'Uploaded in the demonstration. Details only.', tone: f.division || 'stone', updatedAt: now, ownerId: me }
    attempt(() => workspace.saveDocument(doc), 'Document details recorded')
    onClose(); setQuery({ doc: doc.id })
  }
  return <Modal open onClose={onClose} size="wide" title="Upload a document" sub="Demonstration: only the file's details are recorded"
    footer={<><span className="small faint grow">Files would go to secure storage, which requires configuration.</span><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" disabled={!f.name.trim() || sensitive} onClick={save}>Record document</Btn></>}>
    <div className="col gap16">
      <label className={cx('dropzone', over && 'over')} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); pickFile(e.dataTransfer.files[0]) }} style={{ cursor: 'pointer', display: 'block' }}>
        <Icon name="upload" size={20} /><div className="strong mt4">Drop a file or choose one</div><div className="xs faint">Only the name is read. The file is not uploaded or kept anywhere.</div>
        <input type="file" className="sr" onChange={e => pickFile(e.target.files?.[0])} />
      </label>
      <div className="form-grid">
        <Field label="File name" className="full" error={sensitive ? 'Sensitive participant records are not stored in the library.' : undefined}><input className="input" value={f.name} onChange={e => set({ name: e.target.value, kind: guessKind(e.target.value) })} placeholder="e.g. Spring retreat brochure.pdf" /></Field>
        <Field label="Folder"><select className="select" value={f.folder} onChange={e => set({ folder: e.target.value })}>{FOLDERS.map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Type"><select className="select" value={f.kind} onChange={e => set({ kind: e.target.value as DocumentFile['kind'] })}>{(['pdf', 'doc', 'sheet', 'image', 'template', 'video'] as const).map(k => <option key={k} value={k}>{k.toUpperCase()}</option>)}</select></Field>
        <Field label="Access" hint={PERM[f.permission].hint}><select className="select" value={f.permission} onChange={e => set({ permission: e.target.value as DocumentFile['permission'] })}>{(Object.keys(PERM) as DocumentFile['permission'][]).map(k => <option key={k} value={k}>{PERM[k].label}</option>)}</select></Field>
        <Field label="Division"><select className="select" value={f.division} onChange={e => set({ division: e.target.value as DivisionId | '' })}><option value="">Organisation-wide</option>{DIVISIONS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <Field label="Linked experience"><select className="select" value={f.experienceId} onChange={e => set({ experienceId: e.target.value })}><option value="">None</option>{exps.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</select></Field>
        <Field label="Tags" hint="Comma separated"><input className="input" value={f.tags} onChange={e => set({ tags: e.target.value })} /></Field>
        <Field label="Description" className="full"><textarea className="textarea" value={f.description} onChange={e => set({ description: e.target.value })} style={{ minHeight: 60 }} /></Field>
      </div>
      {sensitive && <Callout tone="warn">Passports, health information, IDs and emergency contacts need the restricted secure workflow (production only). They are never recorded in the general library.</Callout>}
    </div>
  </Modal>
}
