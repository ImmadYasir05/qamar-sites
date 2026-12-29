import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@/ui/icons'
import { navigate } from '@/lib/router'
import { getDB, useDB } from '@/data/db'
import { workspace, core } from '@/services'
import { cx } from '@/lib/format'
import type { QuickKind } from './QuickCreate'

export function usePaletteHotkey(open: () => void) {
  useEffect(() => { const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open() } if (e.key === '/' && !(e.target as HTMLElement).closest('input, textarea, select')) { e.preventDefault(); open() } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [open])
}
interface Item { id: string; group: string; label: string; sub?: string; icon: string; run: () => void; keywords?: string }
export function CommandPalette({ open, onClose, onQuick, onGuide }: { open: boolean; onClose: () => void; onQuick: (k: QuickKind) => void; onGuide: () => void }) {
  const [q, setQ] = useState('')
  const [act, setAct] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const recent = useDB(d => d.recent)
  useEffect(() => { if (open) { setQ(''); setAct(0) } }, [open])
  const go = (to: string) => () => { onClose(); navigate(to) }
  const commands: Item[] = useMemo(() => [
    { id: 'c-contact', group: 'Actions', label: 'Create contact', icon: 'user', run: () => onQuick('contact'), keywords: 'new person member add' },
    { id: 'c-event', group: 'Actions', label: 'Create event', icon: 'calendar', run: () => onQuick('event'), keywords: 'new event schedule' },
    { id: 'c-task', group: 'Actions', label: 'Create task', icon: 'checks', run: () => onQuick('task'), keywords: 'todo new' },
    { id: 'c-campaign', group: 'Actions', label: 'Draft campaign', icon: 'megaphone', run: () => onQuick('campaign'), keywords: 'marketing email new' },
    { id: 'c-invoice', group: 'Actions', label: 'Create invoice', icon: 'receipt', run: go('/finance/invoices/new'), keywords: 'bill payment new' },
    { id: 'c-checkin', group: 'Actions', label: 'Check in a Fajr Move Club class', icon: 'qr', run: go('/strength/checkin'), keywords: 'attendance pass' },
    { id: 'c-retreat', group: 'Actions', label: 'Find retreat', icon: 'compass', run: go('/experiences?type=retreat'), keywords: 'bangladesh umrah trip' },
    { id: 'c-guide', group: 'Actions', label: 'Start the guided demonstration', icon: 'play', run: () => { onClose(); onGuide() }, keywords: 'tour demo scenes' },
    { id: 'c-theme', group: 'Actions', label: 'Toggle dark mode', icon: 'moon', run: () => { core.setTheme(getDB().settings.theme === 'dark' ? 'light' : 'dark'); onClose() }, keywords: 'theme light dark' },
    { id: 'c-site', group: 'Actions', label: 'Open public website preview', icon: 'globe', run: () => { onClose(); window.open('#/site', '_blank') }, keywords: 'preview public' },
    ...[['Overview', '/overview', 'overview'], ['Inbox', '/inbox', 'inbox'], ['Calendar', '/calendar', 'calendar'], ['Community', '/community', 'people'], ['Applications', '/applications', 'file'], ['Experiences', '/experiences', 'compass'], ['Sahra & Strength', '/strength', 'dumbbell'], ['Soul Strikers FC', '/football', 'ball'], ['Sahra Academy', '/academy', 'book'], ['Finance', '/finance', 'coins'], ['Marketing', '/marketing', 'megaphone'], ['Website', '/website', 'globe'], ['Operations', '/operations', 'checks'], ['Analytics', '/analytics', 'chart'], ['Automations', '/automations', 'bolt'], ['Settings', '/settings', 'gear'], ['Documentation', '/docs', 'book']].map(([l, to, ic]) => ({ id: 'n' + to, group: 'Go to', label: l, icon: ic, run: go(to) })),
  ], []) // eslint-disable-line react-hooks/exhaustive-deps
  const items: Item[] = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return [...recent.map(r => ({ id: 'r' + r.id, group: 'Recently viewed', label: r.label, icon: 'history', run: go(r.href) })), ...commands.filter(c => c.group === 'Actions').slice(0, 6), ...commands.filter(c => c.group === 'Go to').slice(0, 8)]
    const cmds = commands.filter(c => (c.label + ' ' + (c.keywords ?? '')).toLowerCase().includes(s))
    const hits = workspace.search(q).map(h => ({ id: h.type + h.id, group: h.group, label: h.title, sub: h.subtitle, icon: { contact: 'user', experience: 'compass', application: 'file', coaching: 'dumbbell', football: 'ball', resource: 'book', order: 'receipt', task: 'checks', invoice: 'receipt', content: 'globe', thread: 'inbox', campaign: 'megaphone' }[h.type] ?? 'dot', run: go(h.href) }))
    return [...cmds, ...hits]
  }, [q, recent, commands]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setAct(0) }, [q])
  useEffect(() => { listRef.current?.querySelector('.act')?.scrollIntoView({ block: 'nearest' }) }, [act])
  if (!open) return null
  let lastGroup = ''
  return createPortal(<>
    <div className="overlay" onClick={onClose} />
    <div className="palette" role="dialog" aria-label="Search and commands" onKeyDown={e => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowDown') { e.preventDefault(); setAct(a => Math.min(items.length - 1, a + 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setAct(a => Math.max(0, a - 1)) } if (e.key === 'Enter') { e.preventDefault(); items[act]?.run() } }}>
      <div className="pi"><Icon name="search" /><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search contacts, retreats, applications, invoices… or type a command" aria-label="Search" role="combobox" aria-expanded="true" aria-controls="palette-list" /></div>
      <div className="res" ref={listRef} id="palette-list" role="listbox">
        {!items.length && <div className="empty"><h4>No results for “{q}”</h4><p>Search covers contacts, retreats, events, applications, training clients, football members, resources, orders, tasks, invoices, website content and the inbox.</p></div>}
        {items.map((it, i) => { const head = it.group !== lastGroup; lastGroup = it.group; return <div key={it.id}>{head && <div className="grp">{it.group}</div>}<div className={cx('it', i === act && 'act')} role="option" aria-selected={i === act} onMouseMove={() => setAct(i)} onClick={() => it.run()}><Icon name={it.icon} /><span className="ellipsis">{it.label}</span>{it.sub && <span className="sub">{it.sub}</span>}</div></div> })}
      </div>
      <div className="foot"><span><span className="kbd">↑</span> <span className="kbd">↓</span> move</span><span><span className="kbd">↵</span> open</span><span><span className="kbd">esc</span> close</span><span className="end">Shortcuts: <span className="kbd">C</span> new task · <span className="kbd">G</span> then <span className="kbd">I</span> inbox · <span className="kbd">[</span> sidebar</span></div>
    </div></>, document.body)
}
