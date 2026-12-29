import { Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useRoute, navigate, href } from '@/lib/router'
import { useDB } from '@/data/db'
import { resetDemo } from '@/data/db'
import { Icon } from '@/ui/icons'
import { Btn, Menu, Avatar, OverlayHost, toast, confirm, Drawer, Seg, Skeleton, Empty, Badge, When, type MenuItem } from '@/ui/kit'
import { cx } from '@/lib/format'
import { core } from '@/services'
import { useScope, type DivisionScope } from './division'
import { PAGES, resolve, preloadPages } from './routes'
import { CommandPalette, usePaletteHotkey } from './Palette'
import { QuickCreate, type QuickKind } from './QuickCreate'
import { DemoGuide, useGuide } from './DemoGuide'

const NAV: { group: string; items: { to: string; label: string; icon: string; match?: string; count?: 'inbox' | 'apps' | 'tasks'; div?: string }[] }[] = [
  { group: 'Workspace', items: [{ to: '/overview', label: 'Overview', icon: 'overview' }, { to: '/inbox', label: 'Inbox', icon: 'inbox', count: 'inbox' }, { to: '/calendar', label: 'Calendar', icon: 'calendar' }, { to: '/operations', label: 'Operations', icon: 'checks', count: 'tasks' }] },
  { group: 'Community', items: [{ to: '/community', label: 'Community', icon: 'people' }, { to: '/applications', label: 'Applications', icon: 'file', count: 'apps' }] },
  { group: 'Divisions', items: [{ to: '/divisions/soul', label: 'Sahra & Soul', icon: 'dot', div: 'soul' }, { to: '/experiences', label: 'Experiences', icon: 'compass' }, { to: '/strength', label: 'Sahra & Strength', icon: 'dot', div: 'strength' }, { to: '/football', label: 'Soul Strikers FC', icon: 'dot', div: 'strikers' }, { to: '/academy', label: 'Sahra Academy', icon: 'dot', div: 'academy' }] },
  { group: 'Business', items: [{ to: '/finance', label: 'Finance', icon: 'coins' }, { to: '/marketing', label: 'Marketing', icon: 'megaphone' }, { to: '/website', label: 'Website', icon: 'globe' }, { to: '/analytics', label: 'Analytics', icon: 'chart' }] },
  { group: 'System', items: [{ to: '/automations', label: 'Automations', icon: 'bolt' }, { to: '/settings', label: 'Settings', icon: 'gear' }] },
]

function useTheme() {
  const theme = useDB(d => d.settings.theme)
  useEffect(() => {
    const apply = () => { const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#14120F' : '#F6F3ED') }
    apply(); const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', apply); return () => mq.removeEventListener('change', apply)
  }, [theme])
  return theme
}

export function Shell() {
  const route = useRoute()
  useTheme()
  const collapsed = useDB(d => d.settings.sidebarCollapsed)
  const [mopen, setMopen] = useState(false)
  const [palette, setPalette] = useState(false)
  const [notifs, setNotifs] = useState(false)
  const [quick, setQuick] = useState<QuickKind | null>(null)
  const guide = useGuide()
  usePaletteHotkey(() => setPalette(true))
  useEffect(() => { const t = setTimeout(preloadPages, 2500); return () => clearTimeout(t) }, [])
  useEffect(() => { setMopen(false); window.scrollTo({ top: 0 }) }, [route.path])
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement; if (t.closest('input, textarea, select, [contenteditable]')) return
      if (e.key === '[' && !e.metaKey && !e.ctrlKey) core.toggleSidebar()
      if (e.key === 'c' && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); setQuick('task') }
      if (e.key === '?' ) { setPalette(true) }
      if (e.key === 'g') { const next = (ev: KeyboardEvent) => { const m: Record<string, string> = { o: '/overview', i: '/inbox', c: '/calendar', p: '/community', a: '/applications', e: '/experiences', f: '/finance', m: '/marketing', w: '/website', s: '/settings', t: '/operations' }; if (m[ev.key]) navigate(m[ev.key]); window.removeEventListener('keydown', next, true) }; window.addEventListener('keydown', next, true); setTimeout(() => window.removeEventListener('keydown', next, true), 1200) }
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [])
  const r = resolve(route.parts)
  const Page = r ? PAGES[r.page] : null
  return <div className={cx('app', collapsed && 'collapsed', mopen && 'mopen')}>
    <Sidebar onNavigate={() => setMopen(false)} />
    {mopen && <div className="overlay mobile-only" style={{ zIndex: 19 }} onClick={() => setMopen(false)} />}
    <div className="main">
      <Topbar onMenu={() => setMopen(true)} onSearch={() => setPalette(true)} onNotifs={() => setNotifs(true)} onQuick={setQuick} onGuide={guide.toggle} />
      <main className="content" id="main">
        <Suspense fallback={<PageSkeleton />}>
          {Page ? <Page key={route.path} params={r!.params} query={route.query} /> : <Empty title="Page not found" body="That address doesn't match a page in Sahra Command." action={<Btn to="/overview">Go to overview</Btn>} />}
        </Suspense>
      </main>
    </div>
    <MobileNav onMore={() => setMopen(true)} onSearch={() => setPalette(true)} />
    <CommandPalette open={palette} onClose={() => setPalette(false)} onQuick={k => { setPalette(false); setQuick(k) }} onGuide={() => { setPalette(false); guide.open() }} />
    <Notifications open={notifs} onClose={() => setNotifs(false)} />
    <QuickCreate kind={quick} onClose={() => setQuick(null)} />
    <DemoGuide state={guide} />
    <OverlayHost />
  </div>
}
function PageSkeleton() { return <div className="col gap12"><Skeleton h={18} w={220} /><Skeleton h={12} w={340} /><div className="grid g4 mt16">{[0, 1, 2, 3].map(i => <Skeleton key={i} h={74} />)}</div><Skeleton h={260} className="mt16" /></div> }

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const route = useRoute()
  const { scope, setScope } = useScope()
  const counts = useDB(d => ({ inbox: d.threads.filter(t => t.unread && t.status !== 'resolved').length, apps: d.applications.filter(a => a.status === 'new').length, tasks: d.tasks.filter(t => t.status !== 'done' && t.assigneeId === d.settings.currentUserId).length }))
  const [closed, setClosed] = useState<Record<string, boolean>>(() => JSON.parse(localStorage.getItem('sc:navclosed') ?? '{}'))
  const toggle = (g: string) => { const n = { ...closed, [g]: !closed[g] }; setClosed(n); localStorage.setItem('sc:navclosed', JSON.stringify(n)) }
  const divisions = useDB(d => d.divisions)
  const recent = useDB(d => d.recent.slice(0, 4))
  const active = (to: string) => route.path === to || (to !== '/overview' && route.path.startsWith(to + '/')) || (to === '/overview' && route.path === '/')
  const scopeItems: MenuItem[] = [{ header: 'View' }, { label: 'All divisions', icon: 'layers', onClick: () => setScope('all') }, { sep: true }, ...divisions.map(dv => ({ label: dv.name, icon: 'dot', onClick: () => setScope(dv.id as DivisionScope), hint: dv.confirmed ? undefined : 'unconfirmed' }))]
  const scopeLabel = scope === 'all' ? 'All divisions' : divisions.find(d => d.id === scope)?.name
  return <aside className="side" aria-label="Main navigation">
    <div className="side-head"><a href={href('/overview')} className="row" style={{ gap: 10, minWidth: 0 }}><span className="mark" aria-hidden="true">S&amp;S</span><span className="wordmark">SAHRA COMMAND<small>Sahra &amp; Soul operations</small></span></a></div>
    <div style={{ padding: '10px 8px 0' }}>
      <Menu items={scopeItems} trigger={p => <button className="btn sm block" style={{ justifyContent: 'flex-start' }} {...p} data-guide="division-switcher" title="Switch between all divisions and a single division"><i className="dotc" style={{ width: 8, height: 8, borderRadius: 2, background: scope === 'all' ? 'linear-gradient(135deg, var(--div-soul) 50%, var(--div-strength) 50%)' : `var(--div-${scope})` }} /><span className="ellipsis grow" style={{ textAlign: 'left' }}>{scopeLabel}</span><Icon name="chevronDown" /></button>} />
    </div>
    <nav className="side-scroll">
      {NAV.map(g => <div key={g.group} className="nav-group">
        <button className="nav-label" onClick={() => toggle(g.group)} aria-expanded={!closed[g.group]}>{g.group}<Icon name={closed[g.group] ? 'chevron' : 'chevronDown'} size={12} /></button>
        {!closed[g.group] && g.items.map(i => <a key={i.to} href={href(i.to)} onClick={onNavigate} className={cx('nav-item', active(i.to) && 'on')} title={i.label} aria-current={active(i.to) ? 'page' : undefined}>
          {i.div ? <i className="dotc" style={{ background: `var(--div-${i.div})`, margin: '0 4px' }} /> : <Icon name={i.icon} />}<span>{i.label}</span>{i.count && counts[i.count] > 0 && <span className="count">{counts[i.count]}</span>}
        </a>)}
      </div>)}
      {recent.length > 0 && <div className="nav-group"><div className="nav-label" style={{ cursor: 'default' }}>Recently viewed</div>{recent.map(r => <a key={r.type + r.id} href={href(r.href)} onClick={onNavigate} className="nav-item" title={r.label}><Icon name="history" /><span className="ellipsis">{r.label}</span></a>)}</div>}
    </nav>
    <div className="side-foot"><Btn variant="ghost" size="sm" icon="sidebar" onClick={() => core.toggleSidebar()} title="Collapse sidebar ( [ )" className="hide-m" style={{ justifyContent: 'flex-start' }}><span className="who">Collapse</span></Btn></div>
  </aside>
}

function Topbar({ onMenu, onSearch, onNotifs, onQuick, onGuide }: { onMenu: () => void; onSearch: () => void; onNotifs: () => void; onQuick: (k: QuickKind) => void; onGuide: () => void }) {
  const unread = useDB(d => d.notifications.filter(n => !n.read && !n.dismissed).length)
  const user = useDB(d => core.currentUser(d))
  const role = useDB(d => core.currentRole(d))
  const viewAs = useDB(d => d.settings.viewAsRoleId)
  const roles = useDB(d => d.roles)
  const theme = useDB(d => d.settings.theme)
  const quick: MenuItem[] = [{ header: 'Create' }, { label: 'Contact', icon: 'user', onClick: () => onQuick('contact'), perm: 'contacts.write' }, { label: 'Event', icon: 'calendar', onClick: () => onQuick('event'), perm: 'experiences.write' }, { label: 'Retreat', icon: 'compass', to: '/experiences?new=retreat', perm: 'experiences.write' }, { label: 'Task', icon: 'checks', onClick: () => onQuick('task'), hint: 'C', perm: 'tasks.write' }, { label: 'Invoice', icon: 'receipt', to: '/finance/invoices/new', perm: 'finance.write' }, { label: 'Campaign draft', icon: 'megaphone', onClick: () => onQuick('campaign'), perm: 'marketing.write' }, { sep: true }, { label: 'Check in a class', icon: 'qr', to: '/strength/checkin', perm: 'classes.checkin' }]
  const account: MenuItem[] = [
    { header: `${user.name} · ${user.title}` },
    { label: 'Settings', icon: 'gear', to: '/settings' },
    { label: 'Documentation', icon: 'book', to: '/docs' },
    { sep: true }, { header: 'Theme' },
    { label: 'Light', icon: theme === 'light' ? 'check' : 'sun', onClick: () => core.setTheme('light') }, { label: 'Dark', icon: theme === 'dark' ? 'check' : 'moon', onClick: () => core.setTheme('dark') }, { label: 'Match device', icon: theme === 'system' ? 'check' : 'phone', onClick: () => core.setTheme('system') },
    { sep: true }, { header: 'Preview as role (demo)' },
    ...roles.map(r => ({ label: r.name, icon: (viewAs ?? user.roleId) === r.id ? 'check' : 'user', onClick: () => { core.setViewAs(r.id === user.roleId ? undefined : r.id); toast(r.id === user.roleId ? 'Back to your own role' : `Previewing as ${r.name}`, { tone: 'info' }) } })),
    { sep: true }, { label: 'Reset demonstration data', icon: 'refresh', danger: true, onClick: async () => { if (await confirm({ title: 'Reset the demonstration?', body: 'Every change made in this browser is replaced with the original fictional dataset. Nothing outside this demo is affected.', confirmLabel: 'Reset demo', danger: true })) { resetDemo(); toast('Demonstration data reset') } } },
  ]
  return <header className="top">
    <Btn variant="ghost" icon="menu" title="Open menu" className="mobile-only" onClick={onMenu} />
    <button className="searchbtn" onClick={onSearch} aria-label="Search and commands" data-guide="search"><Icon name="search" /><span>Search or jump to…</span><span className="kbd">⌘K</span></button>
    <div className="row end gap4">
      <button className="demo-flag hide-m" onClick={onGuide} title="Every person, payment and message in this workspace is fictional. Click for the guided demonstration.">Demo data · Guided tour</button>
      {viewAs && <button className="demo-flag viewas" onClick={() => { core.setViewAs(undefined); toast('Back to your own role') }} title="Stop previewing">Viewing as {role.name}</button>}
      <Menu items={quick} align="end" trigger={p => <Btn variant="primary" size="sm" icon="plus" {...p} data-guide="quick-create"><span className="hide-m">Create</span></Btn>} />
      <button className="btn ghost icon" onClick={onNotifs} title="Notifications" aria-label={`Notifications, ${unread} unread`} style={{ position: 'relative' }}><Icon name="bell" />{unread > 0 && <span style={{ position: 'absolute', top: 5, right: 5, minWidth: 15, height: 15, borderRadius: 8, background: 'var(--rust)', color: '#fff', fontSize: 9.5, display: 'grid', placeItems: 'center', padding: '0 3px', fontWeight: 600 }}>{unread}</span>}</button>
      <Menu items={account} align="end" trigger={p => <button className="btn ghost" style={{ padding: '0 4px' }} {...p} aria-label="Account menu"><Avatar name={user.name} tone={user.tone} /></button>} />
    </div>
  </header>
}

function MobileNav({ onMore, onSearch }: { onMore: () => void; onSearch: () => void }) {
  const route = useRoute()
  const items = [{ to: '/overview', icon: 'overview', label: 'Today' }, { to: '/strength/checkin', icon: 'qr', label: 'Check-in' }, { to: '/applications', icon: 'file', label: 'Review' }, { to: '/calendar', icon: 'calendar', label: 'Schedule' }]
  return <nav className="mnav" aria-label="Mobile navigation">{items.map(i => <a key={i.to} href={href(i.to)} className={cx(route.path.startsWith(i.to) && 'on')}><Icon name={i.icon} />{i.label}</a>)}<button onClick={onMore}><Icon name="menu" />More</button><button style={{ display: 'none' }} onClick={onSearch} /></nav>
}

function Notifications({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [filter, setFilter] = useState<'all' | 'unread'>('unread')
  const list = useDB(d => d.notifications.filter(n => !n.dismissed), [])
  const shown = useMemo(() => list.filter(n => filter === 'all' || !n.read), [list, filter])
  const ICON: Record<string, string> = { application: 'file', event: 'calendar', review: 'eye', task: 'checks', payment: 'coins', class: 'dumbbell', pass: 'tag', content: 'globe', integration: 'link', automation: 'bolt' }
  return <Drawer open={open} onClose={onClose} title="Notifications" actions={<Btn size="sm" variant="ghost" onClick={() => core.markAllRead()}>Mark all read</Btn>}>
    <div className="row mb12"><Seg value={filter} onChange={setFilter} options={[{ id: 'unread', label: `Unread (${list.filter(n => !n.read).length})` }, { id: 'all', label: 'All' }]} /></div>
    {!shown.length && <Empty icon="bell" title="You're all caught up" body="New applications, overdue payments, approvals and integration problems appear here." />}
    <div className="divide">{shown.map(n => <div key={n.id} className="list-row click" style={{ padding: '10px 4px', alignItems: 'flex-start' }} onClick={() => { core.markNotification(n.id); onClose(); navigate(n.href) }}>
      <span className="avatar" style={{ background: n.read ? 'var(--surface-2)' : 'var(--rust-soft)', color: n.read ? 'var(--text-3)' : 'var(--rust)' }}><Icon name={ICON[n.kind] ?? 'bell'} size={13} /></span>
      <div className="grow"><div className={cx(!n.read && 'strong')}>{n.title}</div><div className="small muted">{n.body}</div><div className="xs faint mt4"><When iso={n.at} />{n.division && <> · <Badge plain>{n.division}</Badge></>}</div></div>
      <div className="row gap4" onClick={e => e.stopPropagation()}><Btn size="xs" variant="ghost" icon={n.read ? 'mail' : 'check'} title={n.read ? 'Mark unread' : 'Mark read'} onClick={() => core.markNotification(n.id, !n.read)} /><Btn size="xs" variant="ghost" icon="x" title="Dismiss" onClick={() => core.dismissNotification(n.id)} /></div>
    </div>)}</div>
  </Drawer>
}
export function Frame({ children }: { children: ReactNode }) { return <>{children}</> }
