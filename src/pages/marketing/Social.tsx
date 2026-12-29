import { useEffect, useState } from 'react'
import type { SocialPost } from '@/data/types'
import { useDB } from '@/data/db'
import { workspace, core } from '@/services'
import { Btn, DataTable, Status, Seg, Drawer, Field, Callout, Kanban, UserAvatar, UserSelect, DivTag, Empty, attempt, toast, statusLabel } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useScope, inScope } from '@/shell/division'
import { dateInTz, fmtDate, fmtDateTime, today, startOfMonth, endOfMonth, addMonths, addDays, startOfWeek, monthName, weekdayName, zonedToISO, timeInTz, cx, fmtNum } from '@/lib/format'
import { setQuery } from '@/lib/router'
import { uid } from '@/lib/ids'
import { clone, ACCOUNTS, ACCOUNT_DIV, POST_STATUSES, FORMATS, POST_CATEGORIES, assetDocs } from './shared'

const BANNER = 'Publishing to Instagram requires an approved integration; Command plans and tracks posts.'
type View = 'calendar' | 'board' | 'list'

export default function Social({ query }: { query: URLSearchParams }) {
  const { scope } = useScope()
  const view = (['calendar', 'board', 'list'].includes(query.get('view') ?? '') ? query.get('view') : 'calendar') as View
  const postId = query.get('post')
  const campaignFilter = query.get('campaign') ?? ''
  const [month, setMonth] = useState(() => startOfMonth(today()))
  const [creating, setCreating] = useState<string | null>(null) // date for a new post
  const data = useDB(d => ({
    posts: d.socialPosts.filter(p => inScope(scope, p.division) && (!campaignFilter || p.campaignId === campaignFilter)),
    campaigns: d.campaigns, docs: d.documents,
  }), [scope, campaignFilter])
  const open = (p: SocialPost) => setQuery({ post: p.id })
  const move = (p: SocialPost, status: string) => {
    const next = { ...clone(p), status: status as SocialPost['status'] }
    if (next.status === 'scheduled' && !next.scheduledFor) next.scheduledFor = zonedToISO(addDays(today(), 1), '19:00')
    const prev = p.status
    attempt(() => workspace.savePost(next), () => `Moved to ${statusLabel(status)}`)
    if (status === 'published') toast('Marked as published in the planner. Command did not post anything.', { tone: 'info', action: { label: 'Undo', onClick: () => attempt(() => workspace.savePost({ ...next, status: prev })) } })
  }

  return <div className="col gap12">
    <Callout tone="info">{BANNER}</Callout>
    <div className="filters" style={{ marginBottom: 0 }}>
      <Seg label="View" value={view} onChange={v => setQuery({ view: v === 'calendar' ? undefined : v })} options={[{ id: 'calendar', label: 'Calendar', icon: 'calendar' }, { id: 'board', label: 'Board', icon: 'board' }, { id: 'list', label: 'List', icon: 'list' }]} />
      <select className="select sm" style={{ width: 220 }} value={campaignFilter} onChange={e => setQuery({ campaign: e.target.value || undefined })} aria-label="Campaign"><option value="">All campaigns</option>{data.campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      {view === 'calendar' && <div className="row gap4">
        <Btn size="sm" variant="ghost" icon="chevronLeft" title="Previous month" onClick={() => setMonth(addMonths(month, -1))} />
        <span className="strong small" style={{ minWidth: 110, textAlign: 'center' }}>{monthName(Number(month.slice(5, 7)) - 1, true)} {month.slice(0, 4)}</span>
        <Btn size="sm" variant="ghost" icon="chevron" title="Next month" onClick={() => setMonth(addMonths(month, 1))} />
        <Btn size="sm" variant="ghost" onClick={() => setMonth(startOfMonth(today()))}>Today</Btn>
      </div>}
      <Btn size="sm" variant="primary" icon="plus" className="end" perm="marketing.write" onClick={() => setCreating(addDays(today(), 1))}>New post</Btn>
    </div>

    {view === 'calendar' && <MonthGrid month={month} posts={data.posts} onOpen={open} onNew={date => core.can('marketing.write') ? setCreating(date) : toast('Your role can’t plan posts (needs marketing.write)', { tone: 'bad' })} />}
    {view === 'board' && <Kanban lanes={POST_STATUSES.map(s => ({ id: s, label: statusLabel(s), tone: undefined }))} items={data.posts} laneOf={p => p.status} keyOf={p => p.id} onMove={move} onOpen={open}
      render={p => <><div className="row gap8" style={{ alignItems: 'flex-start' }}><PostThumb post={p} size={38} /><div className="t grow" style={{ fontSize: 12.5, lineHeight: 1.35 }}>{p.caption.length > 80 ? p.caption.slice(0, 80) + '…' : p.caption}</div></div>
        <div className="m"><span>{p.account}</span><span>{p.format}</span>{p.scheduledFor && <span>{fmtDate(dateInTz(p.scheduledFor))}</span>}<span className="end"><UserAvatar id={p.assigneeId} /></span></div></>} />}
    {view === 'list' && <DataTable rows={data.posts} rowKey={p => p.id} onRowClick={open} initialSort={{ key: 'when', dir: 1 }}
      empty={<Empty icon="instagram" title="No posts planned" />}
      columns={[
        { key: 'cap', header: 'Post', render: p => <div className="row gap8" style={{ minWidth: 0 }}><PostThumb post={p} size={34} /><div style={{ minWidth: 0 }}><div className="ellipsis" style={{ maxWidth: 380 }}>{p.caption}</div><div className="xs faint">{p.account} · {p.format} · {p.category}</div></div></div> },
        { key: 'status', header: 'Status', sort: p => POST_STATUSES.indexOf(p.status), render: p => <Status value={p.status} /> },
        { key: 'when', header: 'Planned for', sort: p => p.scheduledFor ?? 'z', render: p => <span className="small tnum">{p.scheduledFor ? fmtDateTime(p.scheduledFor) : '—'}</span> },
        { key: 'camp', header: 'Campaign', render: p => <span className="small">{data.campaigns.find(c => c.id === p.campaignId)?.name ?? <span className="faint">None</span>}</span> },
        { key: 'reach', header: 'Reach (manual)', num: true, render: p => p.manualMetrics?.reach !== undefined ? <span className="tnum">{fmtNum(p.manualMetrics.reach)}</span> : <span className="faint">—</span> },
        { key: 'who', header: 'Assignee', render: p => <UserAvatar id={p.assigneeId} /> },
      ]}
      mobileCard={p => <><div className="row between"><span className="small">{p.account}</span><Status value={p.status} /></div><div className="mt4">{p.caption}</div></>} />}

    {(postId || creating) && <PostEditor key={postId ?? 'new' + creating} id={postId ?? undefined} newDate={creating ?? undefined} onClose={() => { setCreating(null); setQuery({ post: undefined }) }} onCreated={id => { setCreating(null); setQuery({ post: id }) }} />}
  </div>
}

function MonthGrid({ month, posts, onOpen, onNew }: { month: string; posts: SocialPost[]; onOpen: (p: SocialPost) => void; onNew: (date: string) => void }) {
  const start = startOfWeek(month, 0), end = addDays(startOfWeek(endOfMonth(month), 0), 6)
  const days: string[] = []
  for (let x = start; x <= end; x = addDays(x, 1)) days.push(x)
  const byDay = new Map<string, SocialPost[]>()
  for (const p of posts) if (p.scheduledFor) { const k = dateInTz(p.scheduledFor); byDay.set(k, [...(byDay.get(k) ?? []), p]) }
  const unplanned = posts.filter(p => !p.scheduledFor)
  return <>
    <div className="cal">
      <div className="cal-grid">{[0, 1, 2, 3, 4, 5, 6].map(i => <div key={i} className="cal-dow">{weekdayName(i)}</div>)}</div>
      <div className="cal-grid">{days.map(day => {
        const list = (byDay.get(day) ?? []).sort((a, b) => a.scheduledFor!.localeCompare(b.scheduledFor!))
        return <div key={day} className={cx('cal-day', day.slice(0, 7) !== month.slice(0, 7) && 'out', day === today() && 'today')}>
          <button className="dn" title={`Plan a post on ${fmtDate(day)}`} onClick={() => onNew(day)}>{Number(day.slice(8))}</button>
          {list.slice(0, 3).map(p => <button key={p.id} className="mk-cal-post" style={{ ['--dc' as string]: `var(--div-${p.division})` }} onClick={() => onOpen(p)} title={`${p.account} · ${statusLabel(p.status)} · ${p.caption}`}>
            <span className="faint tnum">{timeInTz(p.scheduledFor!)}</span> {p.status === 'published' ? '✓ ' : ''}{p.caption}
          </button>)}
          {list.length > 3 && <button className="more" onClick={() => onOpen(list[3])}>+{list.length - 3} more</button>}
        </div>
      })}</div>
    </div>
    {unplanned.length > 0 && <div className="small muted">{unplanned.length} post{unplanned.length > 1 ? 's' : ''} without a date: {unplanned.map((p, i) => <button key={p.id} className="chip" style={{ marginLeft: i ? 4 : 6 }} onClick={() => onOpen(p)}>{p.caption.slice(0, 32)}</button>)}</div>}
  </>
}

function PostThumb({ post, size = 40 }: { post: SocialPost; size?: number }) {
  const doc = useDB(d => d.documents.find(x => x.id === post.assetId), [post.assetId])
  const tone = doc?.tone ?? post.division
  return <div className={`thumb t-${tone}`} style={{ width: size, height: post.format === 'story' || post.format === 'reel' ? size * 1.4 : size, flex: 'none' }} aria-hidden="true">
    <Icon name={post.format === 'reel' ? 'play' : post.format === 'carousel' ? 'layers' : 'image'} size={14} style={{ color: 'rgba(244,238,229,.85)' }} />
  </div>
}

function blankPost(date: string, campaignId?: string): SocialPost {
  return { id: uid('post'), account: '@sahraandsoul', division: 'soul', campaignId, format: 'feed', caption: '', status: 'idea', scheduledFor: zonedToISO(date, '19:00'), assigneeId: core.currentUser().id, category: 'Announcement' }
}

function PostEditor({ id, newDate, onClose, onCreated }: { id?: string; newDate?: string; onClose: () => void; onCreated: (id: string) => void }) {
  const stored = useDB(d => d.socialPosts.find(p => p.id === id), [id])
  const [p, setP] = useState<SocialPost>(() => stored ? clone(stored) : blankPost(newDate ?? addDays(today(), 1)))
  useEffect(() => { if (stored) setP(clone(stored)) }, [stored?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const opts = useDB(d => ({ campaigns: d.campaigns, assets: assetDocs(d), users: d.users }))
  const [metrics, setMetrics] = useState({ reach: String(stored?.manualMetrics?.reach ?? ''), saves: String(stored?.manualMetrics?.saves ?? '') })
  const enteredBy = useDB(d => d.users.find(u => u.id === p.manualMetrics?.enteredBy)?.name, [p.manualMetrics?.enteredBy])
  const isNew = !stored
  if (id && !stored) return <Drawer open onClose={onClose} title="Post not found"><Empty title="This post no longer exists" /></Drawer>
  const dirty = isNew || JSON.stringify(stored) !== JSON.stringify(p)
  const set = (patch: Partial<SocialPost>) => setP({ ...p, ...patch })
  const date = p.scheduledFor ? dateInTz(p.scheduledFor) : ''
  const time24 = p.scheduledFor ? (() => { const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(p.scheduledFor!)); return t })() : '19:00'
  const save = () => {
    if (!p.caption.trim()) { toast('Add a caption first', { tone: 'bad' }); return }
    const ok = attempt(() => { workspace.savePost(clone(p)); return true }, isNew ? 'Post added to the planner' : 'Post saved')
    if (ok && isNew) onCreated(p.id)
  }
  const reuse = () => {
    const copy: SocialPost = { ...clone(p), id: uid('post'), status: 'draft', manualMetrics: undefined, scheduledFor: p.scheduledFor ? zonedToISO(addDays(dateInTz(p.scheduledFor), 7), time24) : undefined }
    if (attempt(() => { workspace.savePost(copy); return true }, 'Duplicated as a draft, one week later')) onCreated(copy.id)
  }
  const recordMetrics = () => {
    const reach = metrics.reach === '' ? undefined : Math.max(0, Math.round(Number(metrics.reach)))
    const saves = metrics.saves === '' ? undefined : Math.max(0, Math.round(Number(metrics.saves)))
    if ((reach !== undefined && Number.isNaN(reach)) || (saves !== undefined && Number.isNaN(saves))) { toast('Enter whole numbers', { tone: 'bad' }); return }
    const next = { ...p, manualMetrics: { reach, saves, enteredBy: core.currentUser().id, at: new Date().toISOString() } }
    setP(next); attempt(() => workspace.savePost(clone(next)), 'Figures recorded as entered by you')
  }

  return <Drawer open wide onClose={onClose} title={isNew ? 'New post' : p.caption.slice(0, 60) || 'Post'} sub={<span className="row gap8">{p.account} · <Status value={p.status} /></span>}
    actions={!isNew && <Btn size="sm" variant="ghost" icon="copy" perm="marketing.write" onClick={reuse}>Reuse</Btn>}
    footer={<><span className="xs faint grow">{BANNER}</span><Btn onClick={onClose}>Close</Btn><Btn variant="primary" icon="check" perm="marketing.write" disabled={!dirty} onClick={save}>{isNew ? 'Add to planner' : 'Save'}</Btn></>}>
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="col gap12">
        <div className="form-grid">
          <Field label="Account"><select className="select" value={p.account} onChange={e => set({ account: e.target.value, division: ACCOUNT_DIV[e.target.value] ?? p.division })}>{ACCOUNTS.map(a => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Division"><div style={{ paddingTop: 6 }}><DivTag id={p.division} /></div></Field>
          <Field label="Format"><select className="select" value={p.format} onChange={e => set({ format: e.target.value as SocialPost['format'] })}>{FORMATS.map(f => <option key={f} value={f}>{f[0].toUpperCase() + f.slice(1)}</option>)}</select></Field>
          <Field label="Content category"><select className="select" value={p.category} onChange={e => set({ category: e.target.value })}>{[...new Set([...POST_CATEGORIES, p.category])].map(c => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Campaign" className="full"><select className="select" value={p.campaignId ?? ''} onChange={e => set({ campaignId: e.target.value || undefined })}><option value="">None</option>{opts.campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label={<span className="row between">Caption <span className="xs faint tnum">{p.caption.length}/2200</span></span>} className="full" error={!p.caption.trim() && !isNew ? 'A caption is required' : undefined}><textarea className="textarea" rows={5} maxLength={2200} value={p.caption} onChange={e => set({ caption: e.target.value })} placeholder="Write the caption" autoFocus={isNew} /></Field>
          <Field label="Asset" className="full" hint="Demo thumbnails only. Real images live in approved file storage."><select className="select" value={p.assetId ?? ''} onChange={e => set({ assetId: e.target.value || undefined })}><option value="">No asset yet</option>{opts.assets.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
          <Field label="Status"><select className="select" value={p.status} onChange={e => set({ status: e.target.value as SocialPost['status'] })}>{POST_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></Field>
          <Field label="Assignee"><UserSelect className="select" allowEmpty={false} value={p.assigneeId} onChange={v => set({ assigneeId: v ?? p.assigneeId })} /></Field>
          <Field label="Planned date"><input type="date" className="input" value={date} onChange={e => set({ scheduledFor: e.target.value ? zonedToISO(e.target.value, time24) : undefined })} /></Field>
          <Field label="Time (New York)"><input type="time" className="input" value={time24} disabled={!date} onChange={e => set({ scheduledFor: date ? zonedToISO(date, e.target.value || '19:00') : undefined })} /></Field>
        </div>
        {p.status === 'scheduled' && <Callout tone="info">“Scheduled” records the plan. Without the integration, someone posts it by hand at that time.</Callout>}
        {!isNew && <div className="panel" style={{ padding: 12 }}>
          <div className="strong small">Performance (entered by staff)</div>
          <div className="xs faint">Copy the figures from Instagram Insights. Command does not read them automatically.</div>
          <div className="row gap8 mt8">
            <Field label="Reach"><input className="input sm" inputMode="numeric" value={metrics.reach} onChange={e => setMetrics({ ...metrics, reach: e.target.value.replace(/[^\d]/g, '') })} style={{ width: 110 }} /></Field>
            <Field label="Saves"><input className="input sm" inputMode="numeric" value={metrics.saves} onChange={e => setMetrics({ ...metrics, saves: e.target.value.replace(/[^\d]/g, '') })} style={{ width: 110 }} /></Field>
            <Btn size="sm" className="end" style={{ alignSelf: 'flex-end' }} perm="marketing.write" disabled={metrics.reach === '' && metrics.saves === ''} onClick={recordMetrics}>Record</Btn>
          </div>
          {p.manualMetrics && <div className="xs faint mt8">Entered by {enteredBy ?? 'a team member'} · {fmtDateTime(p.manualMetrics.at)}</div>}
        </div>}
      </div>
      <div className="col gap8">
        <div className="eyebrow">Preview</div>
        <PostPreview post={p} assetTone={opts.assets.find(a => a.id === p.assetId)?.tone} />
        <div className="xs faint" style={{ textAlign: 'center' }}>An approximation for planning, not Instagram’s own interface.</div>
      </div>
    </div>
  </Drawer>
}

function PostPreview({ post, assetTone }: { post: SocialPost; assetTone?: string }) {
  const tone = assetTone ?? post.division
  const tall = post.format === 'story' || post.format === 'reel'
  const initials = post.account.replace('@', '').slice(0, 2).toUpperCase()
  return <div className="mk-ig" aria-label="Post preview">
    {!tall && <div className="hd"><span className="av">{initials}</span><span className="strong" style={{ fontSize: 12.5 }}>{post.account.slice(1)}</span><Icon name="more" size={14} className="end" style={{ marginLeft: 'auto' }} /></div>}
    <div className={cx('media thumb', `t-${tone}`, tall ? 'tall' : 'sq')}>
      {tall && <div className="bars"><i /><i /><i /></div>}
      {tall && <div className="row" style={{ position: 'absolute', top: 18, left: 12, gap: 6, color: '#F4EEE5', fontSize: 11.5 }}><span className="av" style={{ width: 22, height: 22, fontSize: 9 }}>{initials}</span>{post.account.slice(1)}</div>}
      <span style={{ fontSize: 13, letterSpacing: '.18em' }}>{post.format === 'reel' ? <Icon name="play" size={28} /> : 'Sahra & Soul'}</span>
      {tall && <div className="ov">{post.caption.slice(0, 140)}</div>}
    </div>
    {post.format === 'carousel' && <div className="dots"><i /><i /><i /><i /></div>}
    {!tall && <><div className="act"><Icon name="heart" size={18} /><Icon name="send" size={18} /><Icon name="star" size={18} style={{ marginLeft: 'auto' }} /></div>
      <div className="cap"><span className="strong">{post.account.slice(1)}</span> {post.caption || <span className="faint">Caption appears here</span>}</div></>}
    {post.scheduledFor && <div className="xs faint" style={{ padding: '0 11px 10px' }}>Planned for {fmtDateTime(post.scheduledFor)}{post.status === 'published' ? ' · marked published' : ''}</div>}
  </div>
}
