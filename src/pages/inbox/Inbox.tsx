// Inbox: one enquiry centre for website forms, email and manually logged DMs across the four divisions.
import { useEffect } from 'react'
import type { PageProps } from '@/shell/routes'
import type { InboxThread } from '@/data/types'
import { useDB, getDB } from '@/data/db'
import { workspace } from '@/services'
import { setQuery } from '@/lib/router'
import { cx, plural } from '@/lib/format'
import { PageHeader, Btn, SearchInput, Empty, Status, Badge, DivTag } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useScope, inScope } from '@/shell/division'
import { CATEGORIES, CHANNELS, lastAt, preview, msgTime, STYLE } from './inboxShared'
import { ThreadView } from './ThreadView'

type StatusF = 'active' | 'open' | 'waiting' | 'resolved' | 'all'
const STATUSES: { id: StatusF; label: string }[] = [{ id: 'active', label: 'Open and waiting' }, { id: 'open', label: 'Open' }, { id: 'waiting', label: 'Waiting' }, { id: 'resolved', label: 'Resolved' }, { id: 'all', label: 'All' }]

export default function Inbox({ query }: PageProps) {
  const { scope } = useScope()
  const cat = query.get('cat') ?? ''
  const status = (query.get('status') as StatusF) || 'active'
  const assignee = query.get('assignee') ?? ''
  const priority = query.get('priority') ?? ''
  const unreadOnly = query.get('unread') === '1'
  const q = query.get('q') ?? ''
  const threadId = query.get('thread') ?? ''
  const me = useDB(d => d.settings.currentUserId)
  const scoped = useDB(d => d.threads.filter(t => !t.division || inScope(scope, t.division)), [scope])
  const users = useDB(d => d.users)

  const matchStatus = (t: InboxThread, s: StatusF) => s === 'all' || (s === 'active' ? t.status !== 'resolved' : t.status === s)
  const matchAssignee = (t: InboxThread) => !assignee || (assignee === 'me' ? t.assigneeId === me : assignee === 'none' ? !t.assigneeId : t.assigneeId === assignee)
  const matchQ = (t: InboxThread) => { if (!q.trim()) return true; const hay = `${t.subject} ${t.name} ${t.email} ${t.messages.map(m => m.body).join(' ')}`.toLowerCase(); return q.toLowerCase().split(/\s+/).every(w => hay.includes(w)) }
  const list = scoped
    .filter(t => (!cat || t.category === cat) && matchStatus(t, status) && matchAssignee(t) && (!priority || t.priority === priority) && (!unreadOnly || t.unread) && matchQ(t))
    .sort((a, b) => lastAt(b).localeCompare(lastAt(a)))
  const base = scoped.filter(t => matchStatus(t, status) && matchAssignee(t) && matchQ(t))
  const catCount = (id: string) => base.filter(t => !id || t.category === id).length
  const unreadCount = scoped.filter(t => t.unread && t.status !== 'resolved').length
  const mineCount = scoped.filter(t => t.assigneeId === me && t.status !== 'resolved').length
  const unassignedCount = scoped.filter(t => !t.assigneeId && t.status !== 'resolved').length
  const anyFilter = !!(cat || assignee || priority || unreadOnly || q || status !== 'active')
  const clear = () => setQuery({ cat: undefined, assignee: undefined, priority: undefined, unread: undefined, q: undefined, status: undefined })

  // keyboard: j / k move through the list when focus isn't in a field
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key !== 'j' && e.key !== 'k') return
      const i = list.findIndex(t => t.id === threadId)
      const next = list[e.key === 'j' ? Math.min(list.length - 1, i + 1) : Math.max(0, i - 1)]
      if (next) setQuery({ thread: next.id })
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [list, threadId])

  const nav = (on: boolean, label: string, icon: string, count: number | undefined, onClick: () => void, dot?: string) =>
    <button key={label} className={cx('ibx-nav', on && 'on')} onClick={onClick} aria-pressed={on}>{dot ? <i style={{ width: 8, height: 8, borderRadius: 2, background: dot, flex: 'none' }} /> : <Icon name={icon} />}<span className="ellipsis">{label}</span>{count !== undefined && <span className="count">{count}</span>}</button>

  const userName = (id?: string) => users.find(u => u.id === id)?.name ?? 'Unassigned'
  const mobileFilters = <div className="ibx-mf">
    <select className="select sm" value={cat} onChange={e => setQuery({ cat: e.target.value || undefined })} aria-label="Category"><option value="">All categories</option>{CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
    <select className="select sm" value={status} onChange={e => setQuery({ status: e.target.value === 'active' ? undefined : e.target.value })} aria-label="Status">{STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
    <select className="select sm" value={assignee} onChange={e => setQuery({ assignee: e.target.value || undefined })} aria-label="Assignee"><option value="">Anyone</option><option value="me">Assigned to me</option><option value="none">Unassigned</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
  </div>

  return <>
    <style>{STYLE}</style>
    <PageHeader title="Inbox" crumbs={[{ label: 'Command', to: '/overview' }, { label: 'Inbox' }]}
      sub={<>{plural(scoped.filter(t => t.status !== 'resolved').length, 'open conversation')} · {unreadCount} unread · replies stay drafts until an approved email integration is connected</>}
      actions={anyFilter ? <Btn size="sm" variant="ghost" onClick={clear}>Reset filters</Btn> : undefined} />
    <div className={cx('ibx', threadId && 'has-thread')}>
      <aside className="ibx-side" aria-label="Inbox filters">
        {nav(!assignee && !unreadOnly && !cat, 'All conversations', 'inbox', catCount(''), () => setQuery({ assignee: undefined, unread: undefined, cat: undefined }))}
        {nav(unreadOnly, 'Unread', 'dot', unreadCount, () => setQuery({ unread: unreadOnly ? undefined : '1' }))}
        {nav(assignee === 'me', 'Assigned to me', 'user', mineCount, () => setQuery({ assignee: assignee === 'me' ? undefined : 'me' }))}
        {nav(assignee === 'none', 'Unassigned', 'people', unassignedCount, () => setQuery({ assignee: assignee === 'none' ? undefined : 'none' }))}
        <div className="eyebrow ibx-sh">Categories</div>
        {CATEGORIES.map(c => nav(cat === c.id, c.label, c.icon, catCount(c.id), () => setQuery({ cat: cat === c.id ? undefined : c.id }), c.division ? `var(--div-${c.division})` : undefined))}
        <div className="eyebrow ibx-sh">Status</div>
        {STATUSES.map(s => nav(status === s.id, s.label, s.id === 'resolved' ? 'checkCircle' : s.id === 'waiting' ? 'clock' : s.id === 'all' ? 'layers' : 'inbox', undefined, () => setQuery({ status: s.id === 'active' ? undefined : s.id })))}
        <div className="eyebrow ibx-sh">Refine</div>
        <div className="col gap8" style={{ padding: '0 6px' }}>
          <select className="select sm" value={assignee} onChange={e => setQuery({ assignee: e.target.value || undefined })} aria-label="Assignee"><option value="">Anyone</option><option value="me">Assigned to me</option><option value="none">Unassigned</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
          <select className="select sm" value={priority} onChange={e => setQuery({ priority: e.target.value || undefined })} aria-label="Priority"><option value="">Any priority</option><option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option></select>
        </div>
        <p className="xs faint" style={{ padding: '14px 8px 4px' }}>Command doesn't read Instagram DMs or WhatsApp. Those conversations are logged by hand until an authorised API is approved.</p>
      </aside>

      <section className="ibx-list" aria-label="Conversations">
        <div className="ibx-lh">
          <SearchInput value={q} onChange={v => setQuery({ q: v || undefined })} placeholder="Search conversations" />
          {mobileFilters}
          <div className="row xs faint" style={{ marginTop: 6 }}><span>{plural(list.length, 'conversation')}</span>{assignee && <span>· {assignee === 'me' ? 'assigned to me' : assignee === 'none' ? 'unassigned' : userName(assignee)}</span>}<span className="end hide-m">j / k to move</span></div>
        </div>
        <div className="ibx-lb">
          {list.length ? list.map(t => { const ch = CHANNELS[t.channel]; const draft = t.messages.some(m => m.draft); return <button key={t.id} className={cx('ibx-item', t.id === threadId && 'on', t.unread && 'unread')} onClick={() => setQuery({ thread: t.id })} aria-current={t.id === threadId}>
            <span className="ibx-dot" aria-label={t.unread ? 'Unread' : undefined} />
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="row gap8"><span className="ibx-name ellipsis grow">{t.name}</span><span className="xs faint" style={{ flex: 'none' }} title={new Date(lastAt(t)).toLocaleString()}>{msgTime(lastAt(t))}</span></div>
              <div className="small ellipsis ibx-subj">{t.subject}</div>
              <div className="xs faint ellipsis">{preview(t)}</div>
              <div className="row gap8 mt4 xs faint">
                <span className="row gap4" title={ch.label}><Icon name={ch.icon} size={12} />{ch.short}</span>
                {t.division ? <DivTag id={t.division} short /> : <span>{CATEGORIES.find(c => c.id === t.category)?.label}</span>}
                {t.priority === 'high' && <Badge tone="warn" plain>High</Badge>}
                {draft && <Badge tone="gold" plain>Draft</Badge>}
                {t.status !== 'open' && <Status value={t.status} />}
              </div>
            </div>
          </button> }) : <Empty icon="inbox" title="No conversations" body={anyFilter ? 'Nothing matches these filters.' : 'New website enquiries and logged messages land here.'} action={anyFilter ? <Btn size="sm" onClick={clear}>Reset filters</Btn> : undefined} />}
        </div>
      </section>

      <section className="ibx-conv" aria-label="Conversation">
        {threadId ? <ThreadPane id={threadId} key={threadId} /> : <div className="ibx-blank"><Empty icon="mail" title="Select a conversation" body="Link enquiries to the right person, assign them, add internal notes and prepare replies. Nothing is sent from the demo." /></div>}
      </section>
    </div>
  </>
}

function ThreadPane({ id }: { id: string }) {
  const exists = useDB(d => d.threads.some(t => t.id === id), [id])
  // Mark as read when opened (once per open).
  useEffect(() => { const t = getDB().threads.find(x => x.id === id); if (t?.unread) workspace.saveThread(id, { unread: false }) }, [id])
  if (!exists) return <div className="ibx-blank"><Empty icon="search" title="Conversation not found" body="It may have been removed when the demo was reset." action={<Btn size="sm" onClick={() => setQuery({ thread: undefined })}>Back to the list</Btn>} /></div>
  return <ThreadView id={id} />
}

