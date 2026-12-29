import { useEffect, useMemo, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { ContentEntry, ContentType, DB, Experience } from '@/data/types'
import { useDB, getDB } from '@/data/db'
import { workspace, core, experiences as expSvc } from '@/services'
import { PageHeader, Btn, Panel, Field, Status, Callout, Empty, SearchInput, Badge, Modal, Seg, KV, DivTag, Verified, Capacity, UserSelect, Menu, When, attempt, confirm, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { fmtRange, fmtDate, fmtDateTime, fmtMoney, slugify, cx, plural } from '@/lib/format'
import { setQuery } from '@/lib/router'

const GROUPS: { type: ContentType; label: string }[] = [
  { type: 'homepage', label: 'Homepage' }, { type: 'experience', label: 'Experiences' }, { type: 'event', label: 'Events' },
  { type: 'class-schedule', label: 'Class schedule' }, { type: 'division', label: 'Divisions' }, { type: 'journal', label: 'Journal' },
  { type: 'resource', label: 'Resources' }, { type: 'gallery', label: 'Gallery' }, { type: 'testimonial', label: 'Testimonials' }, { type: 'faq', label: 'FAQ' },
]
const NOT_LIVE = 'Changes stay inside the demonstration. The live sahraandsoul.com is not connected.'
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Where an entry appears in the public preview. */
export function previewPath(c: Pick<ContentEntry, 'type' | 'slug' | 'status'>) {
  const draft = c.status !== 'published' ? 'preview=1' : ''
  const q = (extra: string) => [extra, draft].filter(Boolean).join('&')
  let path: string
  switch (c.type) {
    case 'homepage': path = '/site'; break
    case 'experience': case 'event': path = `/site/experience/${c.slug}`; break
    case 'class-schedule': return `#/site?${q('s=fajr')}`
    case 'faq': return `#/site?${q('s=faq')}`
    case 'division': return `#/site?${q('s=divisions')}`
    default: path = `/site/page/${c.slug}`
  }
  const s = q('')
  return `#${path}${s ? `?${s}` : ''}`
}
/** Mirrors the public listing logic so staff see exactly what the website would show. */
export function publicLabel(e: Experience, d: DB) {
  const f = expSvc.fill(e, d)
  const label = e.publicStatusLabel ?? (f.full ? (e.waitlistEnabled ? 'Waitlist open' : 'Full') : e.applicationRequired ? 'Applications open' : 'Registration open')
  return { f, label, placesLeft: f.left <= 5 ? f.left : undefined }
}

type Draft = Pick<ContentEntry, 'title' | 'slug' | 'excerpt' | 'body' | 'seo' | 'authorId' | 'linkedExperienceId' | 'division'>
const toDraft = (c: ContentEntry): Draft => ({ title: c.title, slug: c.slug, excerpt: c.excerpt, body: c.body, seo: { ...c.seo }, authorId: c.authorId, linkedExperienceId: c.linkedExperienceId, division: c.division })

export default function Website({ query }: PageProps) {
  const entryId = query.get('entry')
  const view = query.get('view') === 'api' ? 'api' : 'editor'
  const [q, setQ] = useState('')
  const entries = useDB(d => d.content)
  const counts = { published: entries.filter(e => e.status === 'published').length, draft: entries.filter(e => e.status === 'draft').length, scheduled: entries.filter(e => e.status === 'scheduled').length }
  const selected = entries.find(e => e.id === entryId)
  const match = (c: ContentEntry) => !q || `${c.title} ${c.slug} ${c.excerpt}`.toLowerCase().includes(q.toLowerCase())
  return <>
    <style>{WS_CSS}</style>
    <PageHeader title="Website" crumbs={[{ label: 'Business' }, { label: 'Website' }]} sub="Content for the Sahra & Soul 2.0 platform: one record drives listings, detail pages and the calendar."
      meta={<span className="small muted">{counts.published} published · {counts.draft} drafts{counts.scheduled ? ` · ${counts.scheduled} scheduled` : ''}</span>}
      actions={<>
        <Btn size="sm" variant={view === 'api' ? 'primary' : 'default'} icon="key" onClick={() => setQuery({ view: view === 'api' ? undefined : 'api' })}>Public API</Btn>
        <Btn size="sm" icon="ext" onClick={() => window.open('#/site', '_blank')}>Open public preview</Btn>
      </>} />
    <div className="ws-layout">
      <aside className="panel ws-side">
        <div style={{ padding: 10, borderBottom: '1px solid var(--line)' }}><SearchInput value={q} onChange={setQ} placeholder="Search content" /></div>
        <div className="ws-groups">{GROUPS.map(g => {
          const list = entries.filter(e => e.type === g.type && match(e)).sort((a, b) => a.order - b.order)
          if (q && !list.length) return null
          return <div key={g.type} className="ws-group">
            <div className="eyebrow ws-gh">{g.label}<span className="faint tnum">{list.length || ''}</span></div>
            {list.length ? list.map(e => <button key={e.id} className={cx('ws-item', e.id === entryId && 'on')} onClick={() => setQuery({ entry: e.id, view: undefined })}>
              <span className="grow ellipsis">{e.title}</span><Status value={e.status} />
            </button>) : <div className="xs faint" style={{ padding: '2px 10px 6px' }}>No entries yet</div>}
          </div>
        })}</div>
      </aside>
      <main style={{ minWidth: 0 }}>
        {view === 'api' ? <ApiPanel entry={selected} /> : selected ? <Editor key={selected.id} entry={selected} /> : <Panel><Empty icon="globe" title="Choose an entry" body="Pick something on the left to edit it. Drafts can be previewed before they are published." /></Panel>}
      </main>
    </div>
  </>
}

// ---------------------------------------------------------------- editor
function Editor({ entry }: { entry: ContentEntry }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(entry))
  const [note, setNote] = useState('')
  const [scheduling, setScheduling] = useState(false)
  const [when, setWhen] = useState('')
  const [showRev, setShowRev] = useState<string | null>(null)
  useEffect(() => { core.trackRecent('content', entry.id, entry.title, `/website?entry=${entry.id}`) }, [entry.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const ctx = useDB(d => {
    const exp = d.experiences.find(e => e.id === draft.linkedExperienceId)
    return { exp, pl: exp ? publicLabel(exp, d) : undefined, experiences: d.experiences.filter(e => e.status !== 'archived'), divisions: d.divisions, slugs: d.content.filter(c => c.id !== entry.id).map(c => c.slug), users: d.users }
  }, [draft.linkedExperienceId, entry.id])
  const base = toDraft(entry)
  const changed = (Object.keys(draft) as (keyof Draft)[]).filter(k => JSON.stringify(draft[k]) !== JSON.stringify(base[k]))
  const dirty = changed.length > 0
  const set = (p: Partial<Draft>) => setDraft({ ...draft, ...p })
  const slugErr = !draft.slug ? 'Required' : !SLUG_RE.test(draft.slug) ? 'Use lowercase letters, numbers and single hyphens' : ctx.slugs.includes(draft.slug) ? 'Another entry already uses this address' : undefined
  const titleErr = !draft.title.trim() ? 'Required' : undefined
  const valid = !slugErr && !titleErr
  const canPublish = core.can('website.publish')
  const canEdit = core.can('marketing.write')

  const doSave = (n?: string) => {
    if (!valid) { toast(titleErr ? 'Add a title' : `Address: ${slugErr}`, { tone: 'bad' }); return false }
    const patch: Partial<ContentEntry> = {}
    for (const k of changed) (patch as Record<string, unknown>)[k] = draft[k]
    const label = n || note.trim() || `Edited ${changed.map(k => k === 'seo' ? 'SEO' : k === 'linkedExperienceId' ? 'linked experience' : k === 'authorId' ? 'author' : k).join(', ')}`
    const ok = attempt(() => { workspace.saveContent(entry.id, patch, label); return true }, ctx.exp && (patch.title || patch.excerpt !== undefined || patch.body !== undefined) ? `Saved. ${ctx.exp.title} was updated too.` : 'Saved as a new revision')
    if (ok) { setNote(''); setDraft(toDraft(getDB().content.find(c => c.id === entry.id)!)) }
    return !!ok
  }
  const publish = async (status: ContentEntry['status'], at?: string) => {
    if (dirty) { if (!await confirm({ title: 'Save changes first?', body: 'Your edits are saved as a revision, then the status changes.', confirmLabel: 'Save and continue' })) return; if (!doSave()) return }
    const msg = status === 'published' ? 'Published to the demonstration preview. sahraandsoul.com is not connected.' : status === 'scheduled' ? `Scheduled for ${fmtDateTime(at)}` : status === 'archived' ? 'Archived' : 'Moved back to draft. It no longer appears in the preview.'
    const ok = attempt(() => { workspace.publishContent(entry.id, status, at); return true }, msg)
    if (ok) setDraft(toDraft(getDB().content.find(c => c.id === entry.id)!))
    return ok
  }
  const restore = async (revId: string) => {
    const r = entry.revisions.find(x => x.id === revId)!
    if (!await confirm({ title: 'Restore this version?', body: `The title, excerpt and body from ${fmtDateTime(r.at)} replace the current text. The current text is kept as a revision, so this can be undone.`, confirmLabel: 'Restore' })) return
    if (attempt(() => { workspace.restoreRevision(entry.id, revId); return true }, 'Version restored')) { setDraft(toDraft(getDB().content.find(c => c.id === entry.id)!)); setShowRev(null) }
  }
  const openPreview = () => window.open(previewPath({ ...entry, slug: base.slug }), '_blank')
  const isListing = entry.type === 'experience' || entry.type === 'event'

  return <div className="col gap16">
    <div className="row wrap gap8">
      <span className="strong" style={{ fontSize: 15 }}>{entry.title}</span><Status value={entry.status} /><Badge plain>{GROUPS.find(g => g.type === entry.type)?.label}</Badge>
      {entry.status === 'scheduled' && entry.publishAt && <span className="small muted">for {fmtDateTime(entry.publishAt)}</span>}
      <div className="end row wrap gap8">
        {dirty && <span className="xs faint">Unsaved changes</span>}
        <Btn size="sm" variant="ghost" icon="eye" onClick={openPreview} title="Opens the saved version in a new tab">Preview</Btn>
        <Btn size="sm" icon="check" perm="marketing.write" disabled={!dirty} onClick={() => doSave()}>Save draft</Btn>
        {entry.status === 'published'
          ? <Btn size="sm" perm="website.publish" onClick={async () => { if (await confirm({ title: 'Unpublish?', body: `“${entry.title}” leaves the public preview and becomes a draft. You can publish it again at any time.`, confirmLabel: 'Unpublish' })) publish('draft') }}>Unpublish</Btn>
          : <Btn size="sm" variant="primary" icon="globe" perm="website.publish" disabled={!valid} data-guide="publish" onClick={() => publish('published')}>Publish</Btn>}
        <Menu align="end" items={[
          { label: 'Schedule publishing', icon: 'clock', perm: 'website.publish', disabled: entry.status === 'published', onClick: () => { const t = new Date(Date.now() + 86400000); t.setHours(9, 0, 0, 0); setWhen(toLocal(t.toISOString())); setScheduling(true) } },
          ...(entry.status === 'scheduled' ? [{ label: 'Cancel schedule', icon: 'x', perm: 'website.publish' as const, onClick: () => publish('draft') }] : []),
          { label: 'Copy public address', icon: 'link', onClick: () => { navigator.clipboard?.writeText(`https://www.sahraandsoul.com/${base.slug}`).then(() => toast('Address copied'), () => toast('Copy is blocked in this browser', { tone: 'bad' })) } },
          { sep: true },
          { label: 'Archive', icon: 'trash', danger: true, perm: 'website.publish', disabled: entry.status === 'archived', onClick: async () => { if (await confirm({ title: 'Archive this entry?', body: 'It leaves the website preview. You can restore it by publishing it again.', confirmLabel: 'Archive', danger: true })) publish('archived') } },
        ]} trigger={p => <Btn size="sm" variant="ghost" icon="more" title="More actions" {...p} />} />
      </div>
    </div>
    <Callout tone="info">{NOT_LIVE}{!canPublish && canEdit && ' Your role can save drafts; publishing needs the founder.'}{!canEdit && ' Your role can view content but not edit it.'}</Callout>

    <div className="grid g-main" style={{ alignItems: 'start' }}>
      <div className="col gap16">
        <Panel title="Content">
          <div className="form-grid">
            <Field label="Title" className="full" error={titleErr}><input className="input" value={draft.title} onChange={e => set({ title: e.target.value })} /></Field>
            <Field label="Address" className="full" error={slugErr} hint={entry.status === 'published' && draft.slug !== base.slug ? 'Changing a published address breaks links people already have.' : `sahraandsoul.com/${isListing ? 'retreats/' : ''}${draft.slug || '…'}`}>
              <div className="row gap4"><input className="input mono" value={draft.slug} onChange={e => set({ slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })} /><Btn size="sm" variant="ghost" title="Generate from the title" icon="refresh" onClick={() => set({ slug: slugify(draft.title) })} /></div>
            </Field>
            <Field label={<span className="row between">Excerpt <span className="xs faint tnum">{draft.excerpt.length}/200</span></span>} className="full" hint="Shown on listings and cards."><textarea className="textarea" rows={2} value={draft.excerpt} onChange={e => set({ excerpt: e.target.value })} /></Field>
            <Field label="Body" className="full" hint="Separate paragraphs with a blank line."><textarea className="textarea" rows={9} value={draft.body} onChange={e => set({ body: e.target.value })} /></Field>
            <Field label="Author"><UserSelect className="select" allowEmpty={false} value={draft.authorId} onChange={v => set({ authorId: v ?? draft.authorId })} /></Field>
            <Field label="Division"><select className="select" value={draft.division ?? ''} onChange={e => set({ division: (e.target.value || undefined) as Draft['division'] })}><option value="">Organisation-wide</option>{ctx.divisions.map(dv => <option key={dv.id} value={dv.id}>{dv.name}{dv.confirmed ? '' : ' (unconfirmed)'}</option>)}</select></Field>
            {(isListing || draft.linkedExperienceId) && <Field label="Linked experience" className="full" hint="Title, excerpt and body edits are copied to the experience record when you save.">
              <select className="select" value={draft.linkedExperienceId ?? ''} onChange={e => set({ linkedExperienceId: e.target.value || undefined })}><option value="">None</option>{ctx.experiences.map(x => <option key={x.id} value={x.id}>{x.title} · {fmtRange(x.startDate, x.endDate)}</option>)}</select>
            </Field>}
          </div>
          <div className="row gap8 mt12"><input className="input sm grow" placeholder="Change note (optional), e.g. Updated dates" value={note} onChange={e => setNote(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && dirty) doSave() }} aria-label="Change note" /><Btn size="sm" perm="marketing.write" disabled={!dirty} onClick={() => doSave()}>Save draft</Btn></div>
        </Panel>

        <Panel title="Search appearance" sub="How the page could look in search results">
          <div className="form-grid">
            <Field label={<span className="row between">SEO title <Counter n={draft.seo.title.length} max={60} /></span>} className="full"><input className="input" value={draft.seo.title} onChange={e => set({ seo: { ...draft.seo, title: e.target.value } })} /></Field>
            <Field label={<span className="row between">Meta description <Counter n={draft.seo.description.length} max={155} /></span>} className="full"><textarea className="textarea" rows={2} value={draft.seo.description} onChange={e => set({ seo: { ...draft.seo, description: e.target.value } })} /></Field>
          </div>
          <div className="ws-serp mt12" aria-label="Search result preview">
            <div className="row gap8"><span className="ws-fav">S</span><span><span className="small" style={{ display: 'block', color: 'var(--text)' }}>Sahra &amp; Soul</span><span className="xs faint">https://www.sahraandsoul.com › {draft.slug}</span></span></div>
            <div className="ws-serp-t">{trunc(draft.seo.title || draft.title, 60)}</div>
            <div className="small muted">{trunc(draft.seo.description || draft.excerpt, 155)}</div>
          </div>
          <div className="row gap8 mt8"><Btn size="xs" variant="ghost" onClick={() => set({ seo: { title: `${draft.title} · Sahra & Soul`.slice(0, 60), description: draft.excerpt.slice(0, 155) } })}>Fill from title and excerpt</Btn></div>
        </Panel>

        <Panel title="Inline preview" sub={entry.status === 'published' ? 'Your current edits, styled like the public site' : 'Draft: not visible to the public'} actions={<Btn size="xs" variant="ghost" icon="ext" onClick={openPreview}>Full page</Btn>}>
          <InlinePreview draft={draft} entry={entry} exp={ctx.exp} label={ctx.pl?.label} placesLeft={ctx.pl?.placesLeft} />
        </Panel>
      </div>

      <div className="col gap16">
        {ctx.exp && ctx.pl && <Panel title="Linked experience" actions={<Btn size="xs" variant="ghost" icon="ext" to={`/experiences/${ctx.exp.id}`} title="Open experience" />}>
          <div className="strong">{ctx.exp.title}</div>
          <div className="small muted mt4">{fmtRange(ctx.exp.startDate, ctx.exp.endDate)} · {ctx.exp.destination}</div>
          <div className="mt4"><Verified v={ctx.exp.verification} compact /></div>
          <div className="mt12"><Capacity taken={ctx.pl.f.taken} capacity={ctx.pl.f.capacity} /></div>
          <div className="mt12"><KV items={[
            ['Experience status', <Status value={ctx.exp.status} />],
            ['Price', ctx.exp.isFree ? 'Free' : fmtMoney(ctx.exp.price)],
            ['Applications', ctx.exp.applicationRequired ? (ctx.exp.applicationDeadline ? `Close ${fmtDate(ctx.exp.applicationDeadline, { year: true })}` : 'By application') : 'Open registration'],
            ['Itinerary', ctx.exp.itineraryStatus === 'published' ? 'Published' : 'Draft (hidden)'],
          ]} /></div>
        </Panel>}
        {ctx.exp && ctx.pl && <Panel title="Availability on the website" sub="What the public listing shows, from live capacity">
          <div className="row wrap gap8"><span className="ws-pill">{ctx.pl.label}</span>{ctx.pl.placesLeft !== undefined && <span className="ws-pill gold">{ctx.pl.placesLeft === 0 ? 'No places left' : `${ctx.pl.placesLeft} place${ctx.pl.placesLeft > 1 ? 's' : ''} left`}</span>}</div>
          <div className="mt12"><KV items={[['Places left', <span className="tnum">{ctx.pl.f.left} of {ctx.pl.f.capacity}</span>], ['In review', <span className="tnum">{ctx.pl.f.pending}</span>], ['Waitlist', <span className="tnum">{ctx.pl.f.waitlist}</span>]]} /></div>
          <div className="xs faint mt8">“Places left” only appears publicly when five or fewer remain. A custom label on the experience (such as “Sold out”) always wins.</div>
        </Panel>}
        <Panel title="Revision history" sub={plural(entry.revisions.length, 'version')} tight>
          {entry.revisions.length ? <div className="divide">{entry.revisions.map((r, i) => <div key={r.id}>
            <button className="list-row" onClick={() => setShowRev(showRev === r.id ? null : r.id)} aria-expanded={showRev === r.id}>
              <Icon name="history" size={14} style={{ color: 'var(--text-3)', flex: 'none' }} />
              <span className="grow"><span className="small ellipsis" style={{ display: 'block' }}>{r.note}</span><span className="xs faint"><When iso={r.at} /> · {ctx.users.find(u => u.id === r.by)?.name ?? 'Sahra Command'}{i === 0 ? ' · previous version' : ''}</span></span>
              <Icon name={showRev === r.id ? 'chevronUp' : 'chevronDown'} size={14} />
            </button>
            {showRev === r.id && <div style={{ padding: '4px 14px 12px' }} className="col gap8">
              <div className="small strong">{r.title}</div><div className="xs muted">{r.excerpt}</div>
              <div className="xs faint" style={{ whiteSpace: 'pre-wrap', maxHeight: 120, overflow: 'auto' }}>{r.body}</div>
              <div className="row"><span className="xs faint">Status then: {r.status}</span><Btn size="xs" className="end" icon="undo" perm="marketing.write" onClick={() => restore(r.id)}>Restore this version</Btn></div>
            </div>}
          </div>)}</div> : <div className="faint small" style={{ padding: 14 }}>No earlier versions.</div>}
        </Panel>
        <Panel title="Details"><KV items={[['Updated', <When iso={entry.updatedAt} />], ['Author', ctx.users.find(u => u.id === entry.authorId)?.name ?? '—'], ['Division', entry.division ? <DivTag id={entry.division} /> : 'Organisation-wide'], ['Order', <span className="tnum">{entry.order}</span>]]} /></Panel>
      </div>
    </div>

    <Modal open={scheduling} onClose={() => setScheduling(false)} title="Schedule publishing" sub="In production the page goes live at this time. In the demonstration it stays scheduled until someone publishes it."
      footer={<><Btn onClick={() => setScheduling(false)}>Cancel</Btn><Btn variant="primary" icon="clock" disabled={!when || new Date(when) <= new Date()} onClick={async () => { if (await publish('scheduled', new Date(when).toISOString())) setScheduling(false) }}>Schedule</Btn></>}>
      <Field label="Publish at (your local time)" error={when && new Date(when) <= new Date() ? 'Choose a time in the future' : undefined}><input type="datetime-local" className="input" value={when} onChange={e => setWhen(e.target.value)} /></Field>
      <div className="mt12"><Callout tone="info">{NOT_LIVE}</Callout></div>
    </Modal>
  </div>
}
const toLocal = (iso: string) => { const dt = new Date(iso); const p = (n: number) => String(n).padStart(2, '0'); return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}T${p(dt.getHours())}:${p(dt.getMinutes())}` }
const trunc = (s: string, n: number) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s
function Counter({ n, max }: { n: number; max: number }) { return <span className="xs tnum" style={{ color: n > max ? 'var(--bad)' : n > max * 0.9 ? 'var(--warn)' : 'var(--text-3)', fontWeight: 400 }}>{n}/{max}</span> }

function InlinePreview({ draft, entry, exp, label, placesLeft }: { draft: Draft; entry: ContentEntry; exp?: Experience; label?: string; placesLeft?: number }) {
  const paras = draft.body.split(/\n\s*\n/).filter(Boolean)
  return <div className="ws-pv">
    {entry.status !== 'published' && <div className="ws-pv-ribbon">Draft preview · not visible to the public</div>}
    {exp ? <>
      <div className="ws-pv-row"><span className="d">{fmtRange(exp.startDate, exp.endDate)}</span><span className="n">{draft.title || 'Untitled'}</span><span className="go">→</span></div>
      <div className="ws-pv-meta">{label && <span className="ws-pill dark">{label}</span>}{placesLeft !== undefined && <span className="ws-pill dark gold">{placesLeft} left</span>}<span>{exp.destination}</span></div>
    </> : <div className="ws-pv-h">{draft.title || 'Untitled'}</div>}
    {draft.excerpt && <p className="ws-pv-ex">{draft.excerpt}</p>}
    {paras.slice(0, 3).map((p, i) => <p key={i} className="ws-pv-p">{p}</p>)}
    {paras.length > 3 && <p className="ws-pv-p" style={{ opacity: .6 }}>…</p>}
  </div>
}

// ---------------------------------------------------------------- public API
const ENDPOINTS: { method: 'GET' | 'POST'; path: string; desc: string }[] = [
  { method: 'GET', path: '/public/v1/experiences', desc: 'Published retreats and events with dates, status label and places left (only when five or fewer).' },
  { method: 'GET', path: '/public/v1/experiences/:slug', desc: 'One published listing with its body and the published itinerary, if any.' },
  { method: 'GET', path: '/public/v1/classes', desc: 'Upcoming Fajr Move Club classes: date, time and masjid.' },
  { method: 'POST', path: '/public/v1/applications', desc: 'A completed application. Matches an existing contact by email or creates one, then files a New application.' },
  { method: 'POST', path: '/public/v1/partials', desc: 'Saves progress after each form step so unfinished applications can be followed up.' },
  { method: 'POST', path: '/public/v1/newsletter', desc: 'Newsletter sign-up with explicit marketing consent.' },
]
function ApiPanel({ entry }: { entry?: ContentEntry }) {
  const [sample, setSample] = useState<'list' | 'detail' | 'classes'>('list')
  const data = useDB(d => ({ listings: workspace.publicApi.listings(d), classes: workspace.publicApi.schedule(d), d }))
  const slug = entry && (entry.type === 'experience' || entry.type === 'event') && entry.status === 'published' ? entry.slug : data.listings[0]?.slug
  const json = useMemo(() => {
    if (sample === 'list') return { data: data.listings.map(({ body: _b, ...rest }) => rest) }
    if (sample === 'classes') return { data: data.classes }
    const l = data.listings.find(x => x.slug === slug)
    return l ? { data: { ...l, itinerary: l.experienceId ? workspace.publicApi.itinerary(l.experienceId, data.d) : null } } : { error: 'not_found' }
  }, [sample, data, slug])
  const text = JSON.stringify(json, null, 2)
  return <div className="col gap16">
    <Callout tone="info">The customer-facing site reads from this API. It only returns published content. {NOT_LIVE}</Callout>
    <Panel title="Endpoints" tight>
      <div className="divide">{ENDPOINTS.map(e => <div key={e.path + e.method} className="list-row" style={{ alignItems: 'flex-start' }}>
        <Badge tone={e.method === 'GET' ? 'info' : 'olive'}>{e.method}</Badge>
        <div className="grow"><code>{e.path}</code><div className="xs muted mt4">{e.desc}</div></div>
      </div>)}</div>
    </Panel>
    <div className="grid g-main" style={{ alignItems: 'start' }}>
      <Panel title="Response right now" sub="Generated live from the demo store" actions={<Seg label="Endpoint" value={sample} onChange={setSample} options={[{ id: 'list', label: 'Listings' }, { id: 'detail', label: 'Detail' }, { id: 'classes', label: 'Classes' }]} />}>
        <div className="xs faint mb8"><code>GET {sample === 'list' ? '/public/v1/experiences' : sample === 'classes' ? '/public/v1/classes' : `/public/v1/experiences/${slug ?? ':slug'}`}</code> · 200 · {(text.length / 1024).toFixed(1)} KB</div>
        <pre style={{ maxHeight: 460, margin: 0 }}>{text}</pre>
      </Panel>
      <Panel title="Never included">
        <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>
          <li>Internal notes and itinerary staff notes</li><li>Contacts, applicants and participants</li><li>Payments, invoices, budgets and deposits received</li><li>Draft, scheduled or archived content</li><li>Exact capacity (only “places left” when five or fewer)</li>
        </ul>
        <div className="mt12"><Btn size="xs" variant="ghost" icon="checkCircle" onClick={() => {
          const bad = ['internalNote', 'contactId', 'email', 'payments', 'notes', 'amountPaid'].filter(k => text.includes(`"${k}"`))
          toast(bad.length ? `Found: ${bad.join(', ')}` : 'Checked: no internal notes, contacts or finance fields in this response.', { tone: bad.length ? 'bad' : 'ok' })
        }}>Check this response</Btn></div>
      </Panel>
    </div>
  </div>
}

const WS_CSS = `
.ws-layout{display:grid;grid-template-columns:272px minmax(0,1fr);gap:16px;align-items:start}
.ws-side{position:sticky;top:64px;max-height:calc(100vh - 84px);display:flex;flex-direction:column;overflow:hidden}
.ws-groups{overflow-y:auto;padding:6px 6px 12px}
.ws-gh{display:flex;justify-content:space-between;padding:10px 10px 4px}
.ws-item{display:flex;align-items:center;gap:8px;width:100%;border:0;background:none;text-align:left;padding:6px 10px;border-radius:6px;font-size:12.5px;cursor:pointer;min-height:32px;color:var(--text-2)}
.ws-item:hover{background:var(--surface-2);color:var(--text)}
.ws-item.on{background:var(--surface-2);color:var(--text);font-weight:550;box-shadow:inset 2px 0 0 var(--rust)}
.ws-serp{border:1px solid var(--line);border-radius:10px;padding:12px 14px;background:var(--raised)}
.ws-serp-t{color:#4a63c7;font-size:17px;line-height:1.3;margin:6px 0 3px}
:root[data-theme='dark'] .ws-serp-t{color:#9fb2ff}
.ws-fav{width:26px;height:26px;border-radius:50%;background:#0E1013;color:#EADFCF;display:grid;place-items:center;font-family:var(--brand-font);font-size:12px;flex:none}
.ws-pill{display:inline-flex;align-items:center;border:1px solid var(--line-2);border-radius:999px;padding:3px 10px;font-size:11px;letter-spacing:.1em;text-transform:uppercase}
.ws-pill.gold{border-color:color-mix(in srgb,var(--gold) 60%,transparent);background:var(--gold-soft)}
.ws-pv{background:#F4EEE5;color:#1A1714;border-radius:14px;padding:22px 22px 18px;position:relative;font-family:var(--font)}
.ws-pv-ribbon{position:absolute;top:0;right:16px;transform:translateY(-50%);background:#4A1A0B;color:#F4EEE5;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;padding:4px 10px;border-radius:999px}
.ws-pv-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 18px;padding-bottom:12px;border-bottom:1px solid #D8CDBD}
.ws-pv-row .d{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#6E6457;min-width:150px}
.ws-pv-row .n{flex:1 1 220px;font-weight:300;font-size:26px;line-height:1.1;letter-spacing:-.02em}
.ws-pv-row .go{width:34px;height:34px;border-radius:50%;border:1px solid #1A1714;display:inline-grid;place-items:center}
.ws-pv-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0;font-size:12.5px;color:#6E6457}
.ws-pv .ws-pill.dark{border-color:rgba(26,23,20,.25);color:#1A1714}
.ws-pv .ws-pill.dark.gold{background:#EADFCF}
.ws-pv-h{font-family:var(--brand-font);font-size:24px;letter-spacing:.04em;margin-bottom:8px}
.ws-pv-ex{font-family:var(--edit-font);font-style:italic;font-size:19px;line-height:1.35;color:#4A1A0B;margin:4px 0 10px}
.ws-pv-p{font-size:14px;line-height:1.65;color:#2B2620;margin:0 0 10px}
@media (max-width:900px){.ws-layout{grid-template-columns:minmax(0,1fr)}.ws-side{position:static;max-height:320px}}
`
