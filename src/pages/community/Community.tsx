// Community: the unified contact database across all four divisions.
import { useMemo, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { Contact, SavedView } from '@/data/types'
import { useDB } from '@/data/db'
import { contacts as contactsSvc, core } from '@/services'
import { navigate, setQuery } from '@/lib/router'
import { csv, download, fmtDate, dateInTz, fmtNum, fullName, plural, today } from '@/lib/format'
import { PageHeader, Btn, Badge, Status, UserAvatar, When, DataTable, Tabs, SearchInput, Menu, Empty, Panel, Callout, attempt, confirm, toast, useLocalState, type Column, type MenuItem } from '@/ui/kit'
import { ContactLink } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { NewContact } from '@/shell/QuickCreate'
import { useScope, inScope, type DivisionScope } from '@/shell/division'
import { DIVISIONS, SOURCES, DivDots, ConsentBadge, readFilters, filterContacts, activeFilterCount, allTags, sourceLabel, linkedCounts, likelyDuplicateGroups, matchReasons, type Filters } from './helpers'
import { ImportModal, MergeModal, TagModal, SaveViewModal } from './CommunityModals'

const ok = (fn: () => void) => attempt(() => { fn(); return true }) === true
const CSS = `
.cm-filters select.select { width: auto; min-width: 0; max-width: 190px }
.cm-filters .input-wrap { min-width: 200px; max-width: 320px }
.cm-views { display: flex; gap: 6px; align-items: center; overflow-x: auto; scrollbar-width: none; margin-bottom: 10px; padding-bottom: 2px }
.cm-views::-webkit-scrollbar { display: none }
.cm-views .chip { height: 26px; padding: 0 10px; font-size: 12px }
.cm-tags { display: flex; gap: 4px; flex-wrap: nowrap; overflow: hidden; align-items: center }
.cm-dup { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px }
.cm-dup > div { border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; background: var(--raised); min-width: 0 }
@media (max-width: 720px) { .cm-filters .input-wrap { max-width: none; width: 100%; flex: 1 1 100% } .cm-filters select.select { flex: 1 1 140px; max-width: none; height: 36px } }
`

export default function Community({ query }: PageProps) {
  const { scope } = useScope()
  const qs = query.toString()
  const f = useMemo(() => readFilters(query), [qs]) // eslint-disable-line react-hooks/exhaustive-deps
  const tab: 'active' | 'archived' | 'duplicates' = query.get('tab') === 'duplicates' ? 'duplicates' : f.status === 'archived' ? 'archived' : 'active'
  const rows = useDB(d => filterContacts(d, f, scope), [qs, scope])
  const meta = useDB(d => {
    const inS = d.contacts.filter(c => inScope(scope, c.divisions))
    const active = inS.filter(c => c.status === 'active')
    return {
      active: active.length, archived: inS.length - active.length, consented: active.filter(c => c.consent.marketingEmail && !c.consent.unsubscribed).length,
      dups: likelyDuplicateGroups(d).filter(g => g.some(c => inScope(scope, c.divisions))).length,
      tags: allTags(d), users: d.users, segments: d.segments,
      regions: [...new Set(d.contacts.map(c => c.region).filter(Boolean))].sort(),
      views: d.savedViews.filter(v => v.module === 'community'),
    }
  }, [scope])
  const [localViews, setLocalViews] = useLocalState<SavedView[]>('community:views', [])
  const [selected, setSelected] = useState<string[]>([])
  const [more, setMore] = useState(false)
  const [modal, setModal] = useState<null | { kind: 'new' | 'import' | 'save' } | { kind: 'tag'; mode: 'add' | 'remove'; ids: string[] }>(null)
  const sel = selected.filter(id => rows.some(r => r.id === id))
  const fc = activeFilterCount(f)
  const moreCount = [f.owner, f.source, f.member, f.newsletter, f.region, f.segment].filter(Boolean).length
  const showMore = more || moreCount > 0

  const set = (patch: Filters) => setQuery(patch)
  const clear = () => { setMore(false); setQuery(Object.fromEntries(Object.keys(f).filter(k => k !== 'status').map(k => [k, undefined]))) }
  const allViews = [...meta.views.map(v => ({ ...v, local: false })), ...localViews.map(v => ({ ...v, local: true }))]
  const viewMatches = (v: SavedView) => { const a = Object.entries(f).filter(([k]) => k !== 'status'); return a.length === Object.keys(v.query).length && a.every(([k, val]) => v.query[k] === val) }
  const applyView = (v: SavedView) => { setSelected([]); navigate('/community' + (Object.keys(v.query).length ? '?' + new URLSearchParams(v.query).toString() : ''), { replace: true }) }

  // ---- bulk actions
  const archive = async (ids: string[]) => {
    const yes = await confirm({ title: `Archive ${plural(ids.length, 'contact')}?`, danger: true, confirmLabel: 'Archive', body: 'Archived contacts leave lists, segments and campaign audiences. Their history is kept and you can restore them from the Archived tab at any time.' })
    if (!yes || !ok(() => contactsSvc.archiveContacts(ids, true))) return
    setSelected([])
    toast(`Archived ${plural(ids.length, 'contact')}`, { action: { label: 'Undo', onClick: () => attempt(() => contactsSvc.archiveContacts(ids, false), 'Restored') } })
  }
  const restore = (ids: string[]) => {
    if (!ok(() => contactsSvc.archiveContacts(ids, false))) return
    setSelected([])
    toast(`Restored ${plural(ids.length, 'contact')}`, { action: { label: 'Undo', onClick: () => attempt(() => contactsSvc.archiveContacts(ids, true), 'Archived again') } })
  }
  const exportCsv = (ids: string[]) => {
    if (!ids.length) { toast('Nothing to export with these filters', { tone: 'info' }); return }
    const data = attempt(() => contactsSvc.exportContacts(ids))
    if (!data) return
    download(`sahra-command-contacts-${today()}.csv`, csv(data))
    toast(`Exported ${plural(ids.length, 'contact')} (fictional demo data). Logged in the audit trail.`)
  }
  const ownerItems = (ids: string[]): MenuItem[] => [{ header: 'Assign owner' }, ...meta.users.map(u => ({ label: u.name, hint: u.title, perm: 'contacts.write' as const, onClick: () => { if (ok(() => contactsSvc.assignOwner(ids, u.id))) toast(`${plural(ids.length, 'contact')} assigned to ${u.name}`) } }))]

  const userById = (id: string) => meta.users.find(u => u.id === id)
  const columns: Column<Contact>[] = [
    { key: 'name', header: 'Name', render: c => <ContactLink id={c.id} />, sort: c => `${c.firstName} ${c.lastName}`.toLowerCase(), width: 200 },
    { key: 'email', header: 'Email', render: c => <span className="muted ellipsis" style={{ display: 'block', maxWidth: 220 }}>{c.email}</span>, sort: c => c.email },
    { key: 'city', header: 'Location', render: c => <span className="ellipsis" style={{ display: 'block', maxWidth: 160 }}>{c.city}{c.region ? <span className="faint">, {c.region}</span> : ''}</span>, sort: c => `${c.region} ${c.city}` },
    { key: 'div', header: 'Divisions', render: c => <DivDots ids={c.divisions} />, sort: c => c.divisions.length },
    { key: 'tags', header: 'Tags', render: c => <span className="cm-tags">{c.tags.slice(0, 2).map(t => <button key={t} className="chip" onClick={e => { e.stopPropagation(); set({ tag: t }) }} title={`Filter by "${t}"`}>{t}</button>)}{c.tags.length > 2 && <span className="xs faint" title={c.tags.slice(2).join(', ')}>+{c.tags.length - 2}</span>}{!c.tags.length && <span className="faint">—</span>}</span> },
    { key: 'owner', header: 'Owner', render: c => <span className="row gap4"><UserAvatar id={c.ownerId} /><span className="xs muted">{userById(c.ownerId)?.name.split(' ')[0]}</span></span>, sort: c => userById(c.ownerId)?.name ?? '' },
    { key: 'consent', header: 'Marketing email', render: c => <ConsentBadge c={c} />, sort: c => c.consent.unsubscribed ? 0 : c.consent.marketingEmail ? 2 : 1 },
    { key: 'last', header: 'Last activity', render: c => <span className="small muted"><When iso={c.lastActivityAt} /></span>, sort: c => c.lastActivityAt },
    { key: 'status', header: 'Status', render: c => <span className="row gap4"><Status value={c.status} />{c.duplicateOf && <Badge tone="gold" plain title="Flagged as a possible duplicate">Duplicate?</Badge>}</span>, sort: c => c.status },
  ]

  const bulk = (ids: string[]) => <span className="row wrap gap4">
    <Btn size="xs" icon="tag" perm="contacts.write" onClick={() => setModal({ kind: 'tag', mode: 'add', ids })}>Add tag</Btn>
    <Btn size="xs" perm="contacts.write" onClick={() => setModal({ kind: 'tag', mode: 'remove', ids })}>Remove tag</Btn>
    <Menu items={ownerItems(ids)} trigger={p => <Btn size="xs" icon="user" perm="contacts.write" {...p}>Owner</Btn>} />
    {tab === 'archived' ? <Btn size="xs" icon="undo" perm="contacts.write" onClick={() => restore(ids)}>Restore</Btn> : <Btn size="xs" icon="folder" perm="contacts.write" onClick={() => archive(ids)}>Archive</Btn>}
    <Btn size="xs" icon="download" perm="contacts.export" onClick={() => exportCsv(ids)}>Export</Btn>
  </span>

  const select = (k: keyof Filters, label: string, opts: { v: string; l: string }[]) =>
    <select className="select sm" aria-label={label} value={f[k] ?? ''} onChange={e => set({ [k]: e.target.value || undefined })} style={f[k] ? { borderColor: 'var(--olive)', background: 'var(--olive-soft)' } : undefined}>
      <option value="">{label}</option>{opts.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  const yesNo = [{ v: 'yes', l: 'yes' }, { v: 'no', l: 'no' }]

  return <>
    <style>{CSS}</style>
    <PageHeader title="Community" crumbs={[{ label: 'Command', to: '/overview' }, { label: 'Community' }]}
      sub={<>{fmtNum(meta.active)} people across the collective · {fmtNum(meta.consented)} with marketing email consent{scope !== 'all' && <> · {DIVISIONS.find(d => d.id === scope)?.name} only</>}</>}
      actions={<>
        <Btn icon="upload" perm="contacts.import" onClick={() => setModal({ kind: 'import' })}>Import</Btn>
        <Btn icon="download" perm="contacts.export" onClick={() => exportCsv(rows.map(r => r.id))} title="Export the contacts that match the current filters">Export</Btn>
        <Btn variant="primary" icon="plus" perm="contacts.write" onClick={() => setModal({ kind: 'new' })}>New contact</Btn>
      </>} />

    <Tabs value={tab} onChange={v => { setSelected([]); setQuery(v === 'duplicates' ? { tab: 'duplicates', status: undefined } : { tab: undefined, status: v === 'archived' ? 'archived' : undefined }) }}
      tabs={[{ id: 'active', label: 'Contacts', count: meta.active }, { id: 'duplicates', label: 'Possible duplicates', count: meta.dups }, { id: 'archived', label: 'Archived', count: meta.archived }]} />

    {tab === 'duplicates' ? <Duplicates scope={scope} /> : <>
      {tab === 'active' && <div className="cm-views" role="group" aria-label="Saved views">
        <span className="xs faint" style={{ flex: 'none' }}>Views</span>
        <button className="chip" aria-pressed={fc === 0 && !f.q} onClick={() => applyView({ id: 'all', module: 'community', name: 'Everyone', query: {}, createdBy: '', shared: true })}>Everyone</button>
        {allViews.map(v => <span key={v.id} className="row gap4" style={{ flex: 'none' }}>
          <button className="chip" aria-pressed={viewMatches(v)} onClick={() => applyView(v)} title={v.shared ? `Shared view · created by ${userById(v.createdBy)?.name ?? 'the team'}` : 'Saved in this browser session'}>{v.name}{v.local && <span className="faint xs">· mine</span>}</button>
          {v.local && viewMatches(v) && <Btn size="xs" variant="ghost" icon="x" title={`Delete view "${v.name}"`} onClick={() => { setLocalViews(localViews.filter(x => x.id !== v.id)); toast(`View "${v.name}" deleted`) }} />}
        </span>)}
        <Btn size="xs" variant="ghost" icon="plus" onClick={() => setModal({ kind: 'save' })} style={{ flex: 'none' }}>Save view</Btn>
        <span style={{ width: 1, height: 18, background: 'var(--line-2)', flex: 'none', margin: '0 4px' }} />
        <span className="xs faint" style={{ flex: 'none' }}>Segments</span>
        {meta.segments.map(sg => <button key={sg.id} className="chip" style={{ flex: 'none' }} aria-pressed={f.segment === sg.id} title={sg.description} onClick={() => set({ segment: f.segment === sg.id ? undefined : sg.id })}><Icon name="layers" size={12} />{sg.name}</button>)}
      </div>}

      <div className="filters cm-filters">
        <SearchInput value={f.q ?? ''} onChange={v => set({ q: v || undefined })} placeholder="Search name, email, city or tag" className="grow" />
        {select('division', 'Any division', DIVISIONS.map(d => ({ v: d.id, l: d.name })))}
        {select('tag', 'Any tag', meta.tags.map(t => ({ v: t, l: t })))}
        {select('consent', 'Any consent', [{ v: 'yes', l: 'Marketing email: yes' }, { v: 'none', l: 'No marketing consent' }, { v: 'unsubscribed', l: 'Unsubscribed' }])}
        <Btn size="sm" icon="filter" variant={showMore ? 'default' : 'ghost'} onClick={() => setMore(!showMore)} aria-expanded={showMore}>More filters{moreCount > 0 && <span className="badge info plain" style={{ height: 17, padding: '0 5px' }}>{moreCount}</span>}</Btn>
        {(fc > 0 || f.q) && <Btn size="sm" variant="ghost" onClick={clear}>Clear</Btn>}
      </div>
      {showMore && <div className="filters cm-filters" style={{ marginTop: -4 }}>
        {select('owner', 'Any owner', meta.users.map(u => ({ v: u.id, l: u.name })))}
        {select('source', 'Any source', SOURCES.map(s => ({ v: s.id, l: s.label })))}
        {select('member', 'Community member', yesNo.map(o => ({ v: o.v, l: `Member: ${o.l}` })))}
        {select('newsletter', 'Newsletter', yesNo.map(o => ({ v: o.v, l: `Newsletter: ${o.l}` })))}
        {select('region', 'Any region', [{ v: 'DMV', l: 'DMV (VA, MD, DC)' }, ...meta.regions.map(r => ({ v: r, l: r }))])}
        {select('segment', 'Marketing segment', meta.segments.map(s => ({ v: s.id, l: s.name })))}
      </div>}
      {f.segment && <div className="mb12"><Callout tone="info">Showing members of the segment <strong>{meta.segments.find(s => s.id === f.segment)?.name ?? 'Unknown'}</strong>. Segment rules decide who a campaign can reach; most include marketing consent.</Callout></div>}
      {tab === 'archived' && <div className="mb12"><Callout>Archived contacts keep their full history but are left out of lists, segments and campaign audiences. Restore them at any time.</Callout></div>}

      <DataTable rows={rows} columns={columns} rowKey={c => c.id} onRowClick={c => navigate(`/community/${c.id}`)}
        selectable selected={sel} onSelect={setSelected} bulk={bulk} initialSort={{ key: 'last', dir: -1 }}
        footerNote={`${plural(rows.length, 'contact')}${fc || f.q ? ' match these filters' : ''}`}
        empty={<Empty icon="people" title={tab === 'archived' ? 'No archived contacts' : 'No contacts match'} body={tab === 'archived' ? 'Contacts you archive appear here.' : 'Try a different search or clear the filters.'} action={fc || f.q ? <Btn size="sm" onClick={clear}>Clear filters</Btn> : undefined} />}
        mobileCard={c => <>
          <div className="row between"><span className="strong">{fullName(c)}</span><ConsentBadge c={c} /></div>
          <div className="xs faint ellipsis">{c.email}</div>
          <div className="kv"><DivDots ids={c.divisions} /><span>{c.city}{c.region ? `, ${c.region}` : ''}</span><span className="row gap4"><UserAvatar id={c.ownerId} />{userById(c.ownerId)?.name.split(' ')[0]}</span><span><When iso={c.lastActivityAt} /></span></div>
          {c.tags.length > 0 && <div className="row wrap gap4 mt4">{c.tags.map(t => <span key={t} className="chip">{t}</span>)}</div>}
        </>} />
      <p className="xs faint mt8">All contacts are fictional demonstration records. Consent is recorded per person and only changes at the member's own request.</p>
    </>}

    {modal?.kind === 'new' && <NewContact onClose={() => setModal(null)} />}
    {modal?.kind === 'import' && <ImportModal onClose={() => setModal(null)} />}
    {modal?.kind === 'tag' && <TagModal ids={modal.ids} mode={modal.mode} onClose={() => setModal(null)} />}
    {modal?.kind === 'save' && <SaveViewModal filters={f} count={rows.length} onClose={() => setModal(null)}
      onSave={name => setLocalViews([...localViews, { id: `lv_${Date.now().toString(36)}`, module: 'community', name, query: Object.fromEntries(Object.entries(f).filter(([k, v]) => v && k !== 'status')) as Record<string, string>, createdBy: core.currentUser().id, shared: false }])} />}
  </>
}

// ------------------------------------------------------------ Possible duplicates
function Duplicates({ scope }: { scope: DivisionScope }) {
  const groups = useDB(d => likelyDuplicateGroups(d).filter(g => g.some(c => inScope(scope, c.divisions))).map(g => g.map(c => ({ c, links: Object.values(linkedCounts(d, c.id)).reduce((a, b) => a + b, 0) }))), [scope])
  const [dismissed, setDismissed] = useLocalState<string[]>('community:dup-dismissed', [])
  const [merge, setMerge] = useState<string[] | null>(null)
  const live = useDB(d => merge ? merge.map(id => d.contacts.find(c => c.id === id)).filter((c): c is Contact => !!c && c.status === 'active') : [], [merge])
  const keyOf = (g: { c: Contact }[]) => g.map(x => x.c.id).sort().join('|')
  const visible = groups.filter(g => !dismissed.includes(keyOf(g)))
  return <div className="col gap12">
    {!visible.length ? <Panel><Empty icon="checkCircle" title="No possible duplicates" body={dismissed.length ? `${plural(dismissed.length, 'group')} marked as not duplicates in this session.` : 'Records that share an email address or a full name show up here.'} action={dismissed.length ? <Btn size="sm" onClick={() => setDismissed([])}>Show dismissed</Btn> : undefined} /></Panel> : <>
      <Callout tone="info">These records share an email address or a full name. Compare them and merge into one person so their journey, payments and messages live in one place. Nothing merges automatically. Phone-only matches are ignored because demo phone numbers are placeholders.</Callout>
      {visible.map(g => {
        const why = [...new Set(g.slice(1).flatMap(x => matchReasons(g[0].c, x.c)))]
        return <Panel key={keyOf(g)} title={<span className="row wrap gap8">{fullName(g[0].c)}<span className="faint small" style={{ fontWeight: 400 }}>{plural(g.length, 'record')}</span>{why.map(w => <Badge key={w} tone="warn" plain>{w}</Badge>)}</span>}
          actions={<span className="row wrap gap4"><Btn size="sm" variant="ghost" onClick={() => { const prev = dismissed; setDismissed([...dismissed, keyOf(g)]); toast('Marked as not duplicates for this session', { action: { label: 'Undo', onClick: () => setDismissed(prev) } }) }}>Not duplicates</Btn><Btn size="sm" variant="primary" icon="layers" perm="contacts.write" onClick={() => setMerge(g.map(x => x.c.id))}>Compare and merge</Btn></span>}>
          <div className="cm-dup">{g.map(({ c, links }) => <div key={c.id}>
            <ContactLink id={c.id} sub={c.email} />
            <div className="col gap4 mt8 xs muted">
              <DivDots ids={c.divisions} />
              <span>Source: {sourceLabel(c.source)} · added {fmtDate(dateInTz(c.createdAt), { year: true })}</span>
              <span className="row gap4">{plural(links, 'linked record')} · Marketing email <ConsentBadge c={c} /></span>
            </div>
          </div>)}</div>
        </Panel>
      })}
    </>}
    {merge && live.length > 1 && <MergeModal group={live} onClose={() => setMerge(null)} />}
  </div>
}
