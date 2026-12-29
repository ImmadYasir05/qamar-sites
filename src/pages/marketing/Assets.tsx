import { useState } from 'react'
import type { DocumentFile } from '@/data/types'
import { useDB } from '@/data/db'
import { Btn, Drawer, Empty, Seg, SearchInput, Badge, DivTag, KV, Callout, Timeline } from '@/ui/kit'
import { ExperienceLink } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { useScope, inScope } from '@/shell/division'
import { fmtDate, dateInTz, plural } from '@/lib/format'
import { setQuery } from '@/lib/router'
import { MK_FOLDERS } from './shared'
import { userName } from '@/services/core'

const KIND_ICON: Record<DocumentFile['kind'], string> = { image: 'image', pdf: 'file', doc: 'file', sheet: 'grid', template: 'layers', video: 'play' }
const size = (b: number) => b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`

export default function Assets({ query }: { query: URLSearchParams }) {
  const { scope } = useScope()
  const folder = query.get('folder') ?? 'all'
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const all = useDB(d => d.documents.filter(x => MK_FOLDERS.includes(x.folder) && (!x.division || inScope(scope, x.division))), [scope])
  const tags = [...new Set(all.flatMap(x => x.tags))].sort()
  const list = all.filter(x => (folder === 'all' || x.folder === folder) && (!tag || x.tags.includes(tag)) && (!q || `${x.name} ${x.description} ${x.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase())))
  const doc = all.find(x => x.id === open)
  return <div className="col gap12">
    <div className="filters" style={{ marginBottom: 0 }}>
      <Seg label="Folder" value={folder} onChange={v => setQuery({ folder: v === 'all' ? undefined : v })} options={[{ id: 'all', label: 'All' }, ...MK_FOLDERS.map(f => ({ id: f, label: `${f} ${all.filter(x => x.folder === f).length}` }))]} />
      <SearchInput value={q} onChange={setQ} placeholder="Search assets" className="grow" />
      <Btn size="sm" icon="upload" disabled title="Uploading needs the secure file storage integration">Upload</Btn>
    </div>
    {tags.length > 0 && <div className="row wrap gap4"><span className="xs faint">Tags</span>{tags.map(t => <button key={t} className="chip" aria-pressed={tag === t} onClick={() => setTag(tag === t ? '' : t)}>{t}</button>)}</div>}
    {list.length ? <div className="mk-thumbs">{list.map(x => <button key={x.id} className="mk-asset" onClick={() => setOpen(x.id)}>
      <div className={`thumb t-${x.tone}`}><Icon name={KIND_ICON[x.kind]} size={22} style={{ color: 'rgba(244,238,229,.8)' }} /><span style={{ position: 'absolute', bottom: 4, left: 0, right: 0 }}>{x.kind}</span></div>
      <div className="b"><div className="small strong ellipsis">{x.name}</div><div className="xs faint ellipsis">{x.folder} · v{x.versions.length} · {fmtDate(dateInTz(x.updatedAt))}</div>
        <div className="row wrap gap4 mt4">{x.tags.slice(0, 3).map(t => <span key={t} className="chip" style={{ height: 18, fontSize: 10.5 }}>{t}</span>)}</div></div>
    </button>)}</div> : <Empty icon="folder" title="No assets match" body="Try another folder or clear the search." />}
    <div className="xs faint">{plural(list.length, 'asset')}. Thumbnails are demo placeholders; files themselves are not stored in the demonstration.</div>
    <Drawer open={!!doc} onClose={() => setOpen(null)} title={doc?.name ?? ''} sub={doc?.folder}>
      {doc && <div className="col gap16">
        <div className={`thumb t-${doc.tone}`} style={{ height: 180 }}><Icon name={KIND_ICON[doc.kind]} size={32} style={{ color: 'rgba(244,238,229,.8)' }} /></div>
        <div className="small">{doc.description}</div>
        <KV items={[
          ['Folder', doc.folder], ['Type', doc.kind], ['Visibility', <Badge tone={doc.permission === 'public' ? 'ok' : doc.permission === 'restricted' ? 'warn' : 'neutral'}>{doc.permission}</Badge>],
          ['Division', doc.division ? <DivTag id={doc.division} /> : <span className="faint">All</span>], ['Experience', doc.experienceId ? <ExperienceLink id={doc.experienceId} /> : <span className="faint">None</span>],
          ['Tags', doc.tags.length ? doc.tags.join(', ') : <span className="faint">None</span>], ['Owner', userName(doc.ownerId)], ['Size', size(doc.versions.at(-1)?.size ?? 0)],
        ]} />
        <div><div className="section-title">Versions</div><Timeline items={[...doc.versions].reverse().map(v => ({ at: v.at, label: `v${v.v} · ${v.note}`, meta: <span>{userName(v.by)} · {size(v.size)}</span> }))} /></div>
        <Callout tone="info">Downloading and replacing files needs the secure file storage integration.</Callout>
      </div>}
    </Drawer>
  </div>
}
