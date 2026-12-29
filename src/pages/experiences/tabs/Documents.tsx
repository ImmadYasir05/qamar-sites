import { useState } from 'react'
import type { DocumentFile, Experience } from '@/data/types'
import { useDB } from '@/data/db'
import { core, workspace } from '@/services'
import { Btn, Badge, DataTable, Drawer, Field, Empty, Callout, When, UserAvatar, attempt, toast, type Column, type Tone } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { fmtDate, dateInTz } from '@/lib/format'

const PERM: Record<DocumentFile['permission'], { label: string; tone: Tone; icon: string; hint: string }> = {
  team: { label: 'Team', tone: 'neutral', icon: 'people', hint: 'Everyone on the Sahra Command team' },
  restricted: { label: 'Restricted', tone: 'bad', icon: 'lock', hint: 'Restricted to retreat coordinators' },
  'participant-facing': { label: 'Participant-facing', tone: 'info', icon: 'eye', hint: 'Shared with confirmed participants in their portal' },
  public: { label: 'Public', tone: 'ok', icon: 'globe', hint: 'Can be linked from the public website' },
}
const KIND_ICON: Record<DocumentFile['kind'], string> = { image: 'image', pdf: 'file', doc: 'file', sheet: 'grid', template: 'layers', video: 'play' }
const size = (b: number) => b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`

export function DocumentsTab({ e }: { e: Experience }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const data = useDB(d => ({ docs: d.documents.filter(x => x.experienceId === e.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), canRestricted: core.can('participants.restricted', d) }), [e.id])
  const open = data.docs.find(x => x.id === openId)
  const locked = (x: DocumentFile) => x.permission === 'restricted' && !data.canRestricted
  const columns: Column<DocumentFile>[] = [
    { key: 'name', header: 'Document', sort: x => x.name, render: x => <div className="row gap8" style={{ minWidth: 0 }}><Icon name={locked(x) ? 'lock' : KIND_ICON[x.kind]} style={{ color: 'var(--text-3)', flex: 'none' }} /><div style={{ minWidth: 0 }}><div className="strong ellipsis">{x.name}</div><div className="xs faint ellipsis">{locked(x) ? 'Restricted to retreat coordinators' : x.description}</div></div></div> },
    { key: 'perm', header: 'Access', sort: x => x.permission, render: x => <Badge tone={PERM[x.permission].tone} title={PERM[x.permission].hint}>{x.permission === 'restricted' && <Icon name="lock" size={11} />}{PERM[x.permission].label}</Badge> },
    { key: 'folder', header: 'Folder', sort: x => x.folder, render: x => <span className="small muted">{x.folder}</span> },
    { key: 'v', header: 'Version', num: true, sort: x => x.versions.length, render: x => <span className="tnum small">v{x.versions.at(-1)?.v ?? 1}</span> },
    { key: 'upd', header: 'Updated', sort: x => x.updatedAt, render: x => <span className="small"><When iso={x.updatedAt} /></span> },
    { key: 'own', header: 'Owner', render: x => <UserAvatar id={x.ownerId} /> },
  ]
  return <div className="col gap16">
    <div className="row wrap gap8">
      <div className="row gap8 wrap">{(Object.keys(PERM) as DocumentFile['permission'][]).map(p => <span key={p} className="row gap4 xs muted"><Badge tone={PERM[p].tone}>{PERM[p].label}</Badge>{data.docs.filter(x => x.permission === p).length}</span>)}</div>
      <span className="grow" />
      <Btn size="sm" icon="upload" onClick={() => toast('File uploads need the approved storage integration. In the demo, documents are placeholders.', { tone: 'info' })}>Upload</Btn>
    </div>
    <DataTable rows={data.docs} rowKey={x => x.id} columns={columns} onRowClick={x => setOpenId(x.id)}
      empty={<Empty icon="folder" title="No documents for this experience" body="Brochures, packing guides and partner briefings linked to this experience appear here." />}
      mobileCard={x => <div><div className="row between gap8"><span className="strong ellipsis">{x.name}</span><Badge tone={PERM[x.permission].tone}>{PERM[x.permission].label}</Badge></div><div className="kv"><span>{x.folder}</span><span>v{x.versions.at(-1)?.v ?? 1}</span><span>Updated <When iso={x.updatedAt} /></span></div></div>} />
    <Callout>Participant-facing documents appear in the participant portal preview. Restricted documents are visible only to roles with restricted access. Passport and health records are never stored as documents here.</Callout>
    {open && <Drawer open onClose={() => setOpenId(null)} title={open.name} sub={`${open.folder} · ${PERM[open.permission].hint}`}
      footer={!locked(open) ? <><Btn icon="history" perm="experiences.write" onClick={() => attempt(() => workspace.newVersion(open.id, 'New version (demo)'), 'New version added (placeholder file)')}>Add version</Btn><Btn icon="download" onClick={() => toast('Downloads need the approved storage integration.', { tone: 'info' })}>Download</Btn></> : undefined}>
      {locked(open) ? <div className="empty"><Icon name="lock" /><h4>Restricted to retreat coordinators</h4><p>Your role can see that this document exists, but not its contents or versions (needs participants.restricted).</p></div> : <div className="col gap16">
        <div className={`thumb t-${e.tone || 'stone'}`} style={{ height: 140 }}><span>{open.kind.toUpperCase()} · placeholder preview</span></div>
        <Field label="Description"><div className="small">{open.description}</div></Field>
        <div className="row gap4 wrap">{open.tags.map(t => <span key={t} className="chip">{t}</span>)}<Badge tone={PERM[open.permission].tone}>{PERM[open.permission].label}</Badge></div>
        <div><div className="xp-section">Versions</div><div className="divide">{[...open.versions].reverse().map(v => <div key={v.v} className="row gap8" style={{ padding: '7px 0' }}><span className="strong tnum small" style={{ width: 30 }}>v{v.v}</span><span className="grow small">{v.note}</span><span className="xs faint">{size(v.size)}</span><span className="xs faint">{fmtDate(dateInTz(v.at))}</span><UserAvatar id={v.by} /></div>)}</div></div>
      </div>}
    </Drawer>}
  </div>
}
