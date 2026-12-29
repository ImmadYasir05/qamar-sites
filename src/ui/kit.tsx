// Reusable interface components. Pages compose these rather than styling ad hoc.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import type { DivisionId, Permission, Verification } from '@/data/types'
import { Icon } from './icons'
import { cx, fmtDate, dateInTz, relTime } from '@/lib/format'
import { can, PermissionError } from '@/services/core'
import { useDB } from '@/data/db'
import { href, navigate } from '@/lib/router'

// ------------------------------------------------------------ Button
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'accent' | 'ghost' | 'danger' | 'default' | 'danger-solid'; size?: 'xs' | 'sm' | 'md' | 'lg'; icon?: string; iconRight?: string; perm?: Permission; block?: boolean; to?: string }
export function Btn({ variant = 'default', size = 'md', icon, iconRight, perm, block, className, children, disabled, title, to, onClick, ...rest }: BtnProps) {
  useDB(d => d.settings.viewAsRoleId) // re-render when the previewed role changes
  const blocked = perm ? !can(perm) : false
  const v = variant === 'danger-solid' ? 'danger solid' : variant === 'default' ? '' : variant
  return (
    <button type="button" className={cx('btn', v, size !== 'md' && size, !children && 'icon', block && 'block', className)} disabled={disabled || blocked} title={blocked ? `Your role can't do this (needs ${perm})` : title} aria-label={!children ? title : undefined} onClick={to ? () => navigate(to) : onClick} {...rest}>
      {icon && <Icon name={icon} />}{children}{iconRight && <Icon name={iconRight} />}
    </button>
  )
}
export function A({ to, className, children, ...rest }: { to: string; className?: string; children: ReactNode; title?: string }) { return <a href={href(to)} className={className} {...rest}>{children}</a> }

// ------------------------------------------------------------ Badges
export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'olive' | 'rust' | 'gold' | 'neutral'
export function Badge({ tone = 'neutral', plain, children, title }: { tone?: Tone; plain?: boolean; children: ReactNode; title?: string }) { return <span className={cx('badge', tone !== 'neutral' && tone, plain && 'plain')} title={title}>{children}</span> }
const TONES: Record<string, Tone> = {
  new: 'info', 'under-review': 'warn', 'info-requested': 'gold', accepted: 'ok', waitlisted: 'neutral', declined: 'bad', withdrawn: 'neutral',
  draft: 'neutral', published: 'ok', completed: 'olive', archived: 'neutral', cancelled: 'bad', upcoming: 'info', 'in-progress': 'warn', scheduled: 'info',
  open: 'info', 'partially-paid': 'warn', paid: 'ok', void: 'neutral', overdue: 'bad', succeeded: 'ok', pending: 'warn', refunded: 'neutral', 'partially-refunded': 'gold', failed: 'bad',
  confirmed: 'ok', 'pending-payment': 'warn', attended: 'olive', active: 'ok', expired: 'neutral', lapsed: 'bad', paused: 'neutral',
  todo: 'neutral', blocked: 'bad', done: 'ok', enquiry: 'info', consultation: 'gold', onboarding: 'warn',
  planning: 'neutral', 'ready-for-review': 'warn', approved: 'ok', 'scheduled-demo': 'info', idea: 'neutral', 'in-review': 'warn', 'not-connected': 'neutral', demo: 'gold', 'requires-configuration': 'warn', 'connection-error': 'bad',
  success: 'ok', skipped: 'neutral', error: 'bad', 'duplicate-prevented': 'info', 'preview-not-sent': 'gold', logged: 'neutral', received: 'info', waiting: 'gold', resolved: 'neutral', abandoned: 'warn', converted: 'ok', dismissed: 'neutral', current: 'ok', due: 'warn', 'n/a': 'neutral', high: 'warn', urgent: 'bad', medium: 'neutral', low: 'neutral', normal: 'neutral',
}
const LABELS: Record<string, string> = { 'under-review': 'Under review', 'info-requested': 'Info requested', 'partially-paid': 'Part paid', 'pending-payment': 'Awaiting payment', 'in-progress': 'In progress', 'ready-for-review': 'Ready for review', 'scheduled-demo': 'Scheduled (demo)', 'in-review': 'In review', 'not-connected': 'Not connected', 'requires-configuration': 'Requires configuration', 'connection-error': 'Connection error', 'duplicate-prevented': 'Duplicate prevented', 'preview-not-sent': 'Preview · not sent', 'partially-refunded': 'Part refunded', todo: 'To do', 'n/a': '—' }
export const statusLabel = (s: string) => LABELS[s] ?? s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' ')
export function Status({ value, label }: { value: string; label?: string }) { return <Badge tone={TONES[value] ?? 'neutral'}>{label ?? statusLabel(value)}</Badge> }
export function DivTag({ id, short }: { id?: DivisionId; short?: boolean }) {
  const dv = useDB(d => d.divisions.find(x => x.id === id), [id])
  if (!dv) return <span className="faint">—</span>
  return <span className="divtag"><i style={{ background: dv.color }} />{short ? dv.short : dv.name}{!dv.confirmed && <span className="faint xs" title="Division offerings not confirmed by the founder">·unconfirmed</span>}</span>
}
export function DivDot({ id }: { id?: DivisionId }) { return <i className="dotc" style={{ background: id ? `var(--div-${id})` : 'var(--text-3)', width: 8, height: 8, borderRadius: 2, display: 'inline-block', flex: 'none' }} /> }
export function Verified({ v, compact }: { v?: Verification; compact?: boolean }) {
  if (!v) return null
  return v.verified
    ? <span className="verified" title={`${v.note ?? ''}${v.checkedAt ? ` Checked ${fmtDate(dateInTz(v.checkedAt), { year: true })} on ${v.source}.` : ''}`}><Icon name="checkCircle" />{compact ? 'Verified' : `Public details verified`}</span>
    : <span className="unverified" title={v.note}><Icon name="info" />{compact ? 'Demo' : 'Demo data'}</span>
}
export function Simulated({ children = 'Simulated' }: { children?: ReactNode }) { return <Badge tone="gold" plain title="Fictional demonstration record. No real money moved.">{children}</Badge> }

// ------------------------------------------------------------ Avatar
export function Avatar({ name, tone, size, title }: { name: string; tone?: string; size?: 'md' | 'lg'; title?: string }) {
  const init = name.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0]).join('').toUpperCase()
  const t = tone ?? ['rust', 'olive', 'slate', 'ochre'][name.length % 4]
  return <span className={cx('avatar', size, `t-${t}`)} title={title ?? name}>{init}</span>
}
export function UserAvatar({ id, size }: { id?: string; size?: 'md' | 'lg' }) {
  const u = useDB(d => d.users.find(x => x.id === id), [id])
  if (!u) return <span className="avatar" title="Unassigned">–</span>
  return <Avatar name={u.name} tone={u.tone} size={size} title={`${u.name} · ${u.title}`} />
}
export function UserSelect({ value, onChange, allowEmpty = true, className = 'select sm' }: { value?: string; onChange: (v: string | undefined) => void; allowEmpty?: boolean; className?: string }) {
  const users = useDB(d => d.users)
  return <select className={className} value={value ?? ''} onChange={e => onChange(e.target.value || undefined)}>{allowEmpty && <option value="">Unassigned</option>}{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
}

// ------------------------------------------------------------ Overlay primitives
function useEscape(fn: () => void, on = true) { useEffect(() => { if (!on) return; const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); fn() } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [fn, on]) }
function useFocusFirst(ref: React.RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    if (!on) return
    const prev = document.activeElement as HTMLElement | null
    const t = setTimeout(() => { const r = ref.current; const el = r?.querySelector<HTMLElement>('[data-autofocus]') ?? r?.querySelector<HTMLElement>('.modal-b input:not([type=hidden]):not([disabled]), .modal-b textarea, .modal-b select, .drawer-b input:not([type=hidden]):not([disabled]), .drawer-b textarea') ?? r?.querySelector<HTMLElement>('button:not([disabled])'); el?.focus() }, 20)
    return () => { clearTimeout(t); prev?.focus?.() }
  }, [on, ref])
}
function trapTab(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key !== 'Tab') return
  const els = [...e.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
  if (!els.length) return
  const first = els[0], last = els[els.length - 1]
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
}
export function Modal({ open, onClose, title, children, footer, size, sub }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; size?: 'wide' | 'xl'; sub?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEscape(onClose, open); useFocusFirst(ref, open)
  if (!open) return null
  return createPortal(<>
    <div className="overlay" onClick={onClose} />
    <div className={cx('modal', size)} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} ref={ref} onKeyDown={trapTab}>
      <div className="modal-h"><div className="grow"><h2>{title}</h2>{sub && <div className="small muted mt4">{sub}</div>}</div><Btn variant="ghost" size="sm" icon="x" title="Close" onClick={onClose} /></div>
      <div className="modal-b">{children}</div>
      {footer && <div className="modal-f">{footer}</div>}
    </div></>, document.body)
}
export function Drawer({ open, onClose, title, children, footer, wide, sub, actions }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean; sub?: ReactNode; actions?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEscape(onClose, open); useFocusFirst(ref, open)
  if (!open) return null
  return createPortal(<>
    <div className="overlay" onClick={onClose} />
    <aside className={cx('drawer', wide && 'wide')} role="dialog" aria-modal="true" ref={ref} onKeyDown={trapTab}>
      <div className="drawer-h"><div className="grow" style={{ minWidth: 0 }}><h2 style={{ fontSize: 15 }} className="ellipsis">{title}</h2>{sub && <div className="small muted">{sub}</div>}</div>{actions}<Btn variant="ghost" size="sm" icon="x" title="Close" onClick={onClose} /></div>
      <div className="drawer-b">{children}</div>
      {footer && <div className="drawer-f">{footer}</div>}
    </aside></>, document.body)
}

// ------------------------------------------------------------ confirm() + toast()
type ConfirmOpts = { title: string; body?: ReactNode; confirmLabel?: string; danger?: boolean; cancelLabel?: string }
type ToastT = { id: number; text: ReactNode; tone?: 'ok' | 'bad' | 'info'; action?: { label: string; onClick: () => void } }
let pushConfirm: (o: ConfirmOpts) => Promise<boolean> = async () => window.confirm('Are you sure?')
let pushToast: (t: Omit<ToastT, 'id'>) => void = () => {}
export const confirm = (o: ConfirmOpts) => pushConfirm(o)
export const toast = (text: ReactNode, opts: Omit<ToastT, 'id' | 'text'> = {}) => pushToast({ text, tone: 'ok', ...opts })
/** Runs a service call and turns permission or validation errors into a toast instead of a crash. */
export function attempt<T>(fn: () => T, success?: ReactNode | ((r: T) => ReactNode)): T | undefined {
  try { const r = fn(); if (success) toast(typeof success === 'function' ? (success as (r: T) => ReactNode)(r) : success); return r }
  catch (e) { toast(e instanceof PermissionError ? e.message : (e as Error).message, { tone: 'bad' }); return undefined }
}
export function OverlayHost() {
  const [c, setC] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null)
  const [toasts, setToasts] = useState<ToastT[]>([])
  useEffect(() => {
    pushConfirm = o => new Promise(resolve => setC({ ...o, resolve }))
    let n = 0
    pushToast = t => { const id = ++n; setToasts(x => [...x.slice(-2), { ...t, id }]); setTimeout(() => setToasts(x => x.filter(y => y.id !== id)), t.action ? 7000 : 3800) }
  }, [])
  const close = (v: boolean) => { c?.resolve(v); setC(null) }
  return <>
    <Modal open={!!c} onClose={() => close(false)} title={c?.title ?? ''} footer={<><Btn onClick={() => close(false)}>{c?.cancelLabel ?? 'Cancel'}</Btn><Btn variant={c?.danger ? 'danger-solid' : 'primary'} onClick={() => close(true)} data-autofocus>{c?.confirmLabel ?? 'Confirm'}</Btn></>}>
      <div className="prose muted">{c?.body}</div>
    </Modal>
    {createPortal(<div className="toasts" role="status" aria-live="polite">{toasts.map(t => <div key={t.id} className={cx('toast', t.tone)}><Icon className="ic" name={t.tone === 'bad' ? 'warn' : t.tone === 'info' ? 'info' : 'checkCircle'} /><span className="grow">{t.text}</span>{t.action && <button className="btn sm" onClick={() => { t.action!.onClick(); setToasts(x => x.filter(y => y.id !== t.id)) }}>{t.action.label}</button>}</div>)}</div>, document.body)}
  </>
}

// ------------------------------------------------------------ Menu
export type MenuItem = { label?: ReactNode; icon?: string; onClick?: () => void; danger?: boolean; disabled?: boolean; sep?: boolean; header?: string; to?: string; perm?: Permission; hint?: ReactNode }
export function Menu({ items, trigger, align = 'start' }: { items: MenuItem[]; trigger: (p: { onClick: (e: React.MouseEvent) => void; 'aria-expanded': boolean }) => ReactNode; align?: 'start' | 'end' }) {
  const [pos, setPos] = useState<{ x: number; y: number; up: boolean } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const [act, setAct] = useState(-1)
  const close = useCallback(() => { setPos(null); setAct(-1) }, [])
  useEscape(close, !!pos)
  useEffect(() => { if (!pos) return; const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) close() }; setTimeout(() => window.addEventListener('mousedown', h)); window.addEventListener('scroll', close, true); return () => { window.removeEventListener('mousedown', h); window.removeEventListener('scroll', close, true) } }, [pos, close])
  useLayoutEffect(() => { if (pos && ref.current) { const r = ref.current.getBoundingClientRect(); if (r.right > window.innerWidth - 8) ref.current.style.left = `${window.innerWidth - r.width - 8}px`; if (r.bottom > window.innerHeight - 8) ref.current.style.top = `${Math.max(8, pos.y - r.height - 40)}px` } }, [pos])
  const live = items.filter(i => !i.sep && !i.header)
  const run = (i: MenuItem) => { if (i.disabled || (i.perm && !can(i.perm))) return; close(); if (i.to) navigate(i.to); i.onClick?.() }
  return <>
    {trigger({ onClick: e => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); setPos(pos ? null : { x: align === 'end' ? r.right : r.left, y: r.bottom + 4, up: false }) }, 'aria-expanded': !!pos })}
    {pos && createPortal(<div ref={ref} className="menu" role="menu" style={{ left: align === 'end' ? undefined : pos.x, right: align === 'end' ? window.innerWidth - pos.x : undefined, top: pos.y }} tabIndex={-1}
      onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setAct(a => (a + 1) % live.length) } if (e.key === 'ArrowUp') { e.preventDefault(); setAct(a => (a - 1 + live.length) % live.length) } if (e.key === 'Enter' && act >= 0) { e.preventDefault(); run(live[act]) } }}>
      {items.map((i, k) => i.sep ? <div key={k} className="sep" /> : i.header ? <div key={k} className="mh">{i.header}</div> :
        <button key={k} role="menuitem" className={cx(i.danger && 'danger', live.indexOf(i) === act && 'act')} disabled={i.disabled || (!!i.perm && !can(i.perm))} title={i.perm && !can(i.perm) ? `Needs ${i.perm}` : undefined} onClick={() => run(i)}>{i.icon && <Icon name={i.icon} />}<span className="grow">{i.label}</span>{i.hint && <span className="faint xs">{i.hint}</span>}</button>)}
    </div>, document.body)}
  </>
}
export function MoreMenu({ items, label = 'More actions' }: { items: MenuItem[]; label?: string }) { return <Menu items={items} align="end" trigger={p => <Btn variant="ghost" size="sm" icon="more" title={label} {...p} />} /> }

// ------------------------------------------------------------ Tabs, segmented control, switch
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode; count?: number }[]; value: T; onChange: (v: T) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [ink, setInk] = useState({ x: 0, w: 0 })
  useLayoutEffect(() => { const el = ref.current?.querySelector<HTMLElement>(`[data-tab="${value}"]`); if (el) setInk({ x: el.offsetLeft, w: el.offsetWidth }) }, [value, tabs.length])
  useEffect(() => { const c = ref.current, el = c?.querySelector<HTMLElement>(`[data-tab="${value}"]`); if (c && el) { if (el.offsetLeft < c.scrollLeft) c.scrollLeft = el.offsetLeft - 8; else if (el.offsetLeft + el.offsetWidth > c.scrollLeft + c.clientWidth) c.scrollLeft = el.offsetLeft + el.offsetWidth - c.clientWidth + 8 } }, [value])
  return <div className="tabs" role="tablist" ref={ref} onKeyDown={e => { const i = tabs.findIndex(t => t.id === value); if (e.key === 'ArrowRight') onChange(tabs[(i + 1) % tabs.length].id); if (e.key === 'ArrowLeft') onChange(tabs[(i - 1 + tabs.length) % tabs.length].id) }}>
    {tabs.map(t => <button key={t.id} role="tab" data-tab={t.id} aria-selected={t.id === value} tabIndex={t.id === value ? 0 : -1} onClick={() => onChange(t.id)}>{t.label}{t.count !== undefined && <span className="count">{t.count}</span>}</button>)}
    <span className="ink" style={{ width: ink.w, transform: `translateX(${ink.x}px)` }} />
  </div>
}
export function Seg<T extends string>({ options, value, onChange, label }: { options: { id: T; label: ReactNode; icon?: string }[]; value: T; onChange: (v: T) => void; label?: string }) {
  return <div className="seg" role="group" aria-label={label}>{options.map(o => <button key={o.id} aria-pressed={o.id === value} onClick={() => onChange(o.id)} title={typeof o.label === 'string' ? o.label : undefined}>{o.icon ? <span className="row gap4"><Icon name={o.icon} size={14} />{o.label}</span> : o.label}</button>)}</div>
}
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode; disabled?: boolean }) {
  const btn = <button type="button" role="switch" aria-checked={checked} className="switch" disabled={disabled} onClick={() => onChange(!checked)} aria-label={typeof label === 'string' ? label : undefined} />
  return label ? <label className="row" style={{ cursor: 'pointer' }}>{btn}<span>{label}</span></label> : btn
}
export function Field({ label, hint, error, children, className }: { label?: ReactNode; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  return <div className={cx('field', error && 'invalid', className)}>{label && <label>{label}</label>}{children}{error ? <span className="err">{error}</span> : hint && <span className="hint">{hint}</span>}</div>
}
export function SearchInput({ value, onChange, placeholder = 'Search', autoFocus, className }: { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean; className?: string }) {
  return <div className={cx('input-wrap', className)}><Icon name="search" /><input className="input sm" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} aria-label={placeholder} />{value && <button className="btn ghost xs icon" style={{ position: 'absolute', right: 3 }} onClick={() => onChange('')} title="Clear search"><Icon name="x" /></button>}</div>
}

// ------------------------------------------------------------ Page scaffolding
export function PageHeader({ title, sub, crumbs, actions, meta }: { title: ReactNode; sub?: ReactNode; crumbs?: { label: string; to?: string }[]; actions?: ReactNode; meta?: ReactNode }) {
  useEffect(() => { if (typeof title === 'string') document.title = `${title} · Sahra Command` }, [title])
  return <div className="page-in">
    {crumbs && <nav className="crumbs" aria-label="Breadcrumb">{crumbs.map((c, i) => <span key={i} className="row gap4">{i > 0 && <Icon name="chevron" size={12} />}{c.to ? <A to={c.to}>{c.label}</A> : <span>{c.label}</span>}</span>)}</nav>}
    <div className="ph"><div style={{ minWidth: 0 }}><h1>{title}</h1>{sub && <div className="sub">{sub}</div>}{meta && <div className="row wrap mt8 gap12">{meta}</div>}</div>{actions && <div className="actions">{actions}</div>}</div>
  </div>
}
export function Stat({ label, value, delta, hint, to, onClick, tone }: { label: ReactNode; value: ReactNode; delta?: { value: number; label?: string; invert?: boolean }; hint?: ReactNode; to?: string; onClick?: () => void; tone?: string }) {
  const inner = <><div className="k">{tone && <DivDot id={tone as DivisionId} />}{label}</div><div className="v">{value}</div>{(delta || hint) && <div className="d">{delta && delta.value !== 0 && Number.isFinite(delta.value) && <span className={(delta.value > 0) !== !!delta.invert ? 'up' : 'down'}>{delta.value > 0 ? '▲' : '▼'} {Math.abs(Math.round(delta.value * 100))}% </span>}{delta && delta.label}{hint}</div>}</>
  if (to) return <a href={href(to)} className="stat">{inner}</a>
  if (onClick) return <button className="stat" onClick={onClick}>{inner}</button>
  return <div className="stat">{inner}</div>
}
export function Panel({ title, actions, children, footer, tight, className, sub }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; footer?: ReactNode; tight?: boolean; className?: string; sub?: ReactNode }) {
  return <section className={cx('panel', className)}>{title && <div className="panel-h"><div className="grow" style={{ minWidth: 0 }}><h3>{title}</h3>{sub && <div className="xs faint">{sub}</div>}</div>{actions}</div>}<div className={cx('panel-b', tight && 'tight')}>{children}</div>{footer && <div className="panel-f">{footer}</div>}</section>
}
export function Empty({ icon = 'sparkle', title, body, action }: { icon?: string; title: ReactNode; body?: ReactNode; action?: ReactNode }) { return <div className="empty"><Icon name={icon} /><h4>{title}</h4>{body && <p>{body}</p>}{action && <div className="mt8">{action}</div>}</div> }
export function Skeleton({ h = 14, w = '100%', className }: { h?: number; w?: number | string; className?: string }) { return <div className={cx('skel', className)} style={{ height: h, width: w }} /> }
export function Callout({ tone, icon, children }: { tone?: 'warn' | 'info' | 'bad' | 'ok'; icon?: string; children: ReactNode }) { return <div className={cx('callout', tone)}><Icon name={icon ?? (tone === 'bad' || tone === 'warn' ? 'warn' : 'info')} /><div className="grow">{children}</div></div> }
export function Capacity({ taken, capacity, compact }: { taken: number; capacity: number; compact?: boolean }) {
  const pct = capacity ? Math.min(100, (taken / capacity) * 100) : 0
  return <div className="cap" title={`${taken} of ${capacity} places`}>{!compact && <div className="t"><span>{taken} / {capacity}</span><span>{capacity - taken > 0 ? `${capacity - taken} left` : 'Full'}</span></div>}<div className={cx('bar', compact && 'sm', pct >= 100 ? 'rust' : pct > 80 ? 'warn' : '')}><i style={{ width: `${pct}%` }} /></div></div>
}
export function Progress({ value, max, tone }: { value: number; max: number; tone?: 'rust' | 'warn' }) { return <div className={cx('bar', tone)} role="progressbar" aria-valuenow={value} aria-valuemax={max}><i style={{ width: `${max ? Math.min(100, value / max * 100) : 0}%` }} /></div> }
export function When({ iso }: { iso: string }) { return <span title={new Date(iso).toLocaleString()}>{relTime(iso)}</span> }
export function KV({ items }: { items: [ReactNode, ReactNode][] }) { return <dl className="kv-grid">{items.map(([k, v], i) => <div key={i} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl> }

// ------------------------------------------------------------ Timeline
export function Timeline({ items, empty = 'Nothing yet.' }: { items: { at: string; label: ReactNode; meta?: ReactNode; color?: string; to?: string }[]; empty?: string }) {
  if (!items.length) return <div className="faint small">{empty}</div>
  return <div className="tl">{items.map((i, k) => <div key={k} className="tl-i" style={{ ['--dc' as string]: i.color ?? 'var(--text-3)' }}><div className="t">{i.to ? <A to={i.to} className="strong">{i.label}</A> : i.label}</div><div className="m"><When iso={i.at} />{i.meta}</div></div>)}</div>
}

// ------------------------------------------------------------ Data table
export interface Column<T> { key: string; header: ReactNode; render: (r: T) => ReactNode; sort?: (r: T) => string | number; num?: boolean; width?: number | string; hideBelow?: number; className?: string }
export function DataTable<T>({ rows, columns, rowKey, onRowClick, selectable, selected, onSelect, pageSize = 25, mobileCard, empty, bulk, initialSort, toolbar, footerNote, dense }: {
  rows: T[]; columns: Column<T>[]; rowKey: (r: T) => string; onRowClick?: (r: T) => void; selectable?: boolean; selected?: string[]; onSelect?: (ids: string[]) => void
  pageSize?: number; mobileCard?: (r: T) => ReactNode; empty?: ReactNode; bulk?: (ids: string[]) => ReactNode; initialSort?: { key: string; dir: 1 | -1 }; toolbar?: ReactNode; footerNote?: ReactNode; dense?: boolean
}) {
  const [sort, setSort] = useState(initialSort)
  const [page, setPage] = useState(0)
  const sorted = useMemo(() => { if (!sort) return rows; const c = columns.find(x => x.key === sort.key); if (!c?.sort) return rows; return [...rows].sort((a, b) => { const x = c.sort!(a), y = c.sort!(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir }) }, [rows, sort, columns])
  useEffect(() => { setPage(0) }, [rows.length])
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const view = sorted.slice(page * pageSize, page * pageSize + pageSize)
  const sel = new Set(selected ?? [])
  const allOnPage = view.length > 0 && view.every(r => sel.has(rowKey(r)))
  const toggle = (id: string) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); onSelect?.([...n]) }
  return <div className="tbl-wrap responsive">
    {toolbar}
    {selectable && sel.size > 0 && bulk && <div className="bulkbar"><span className="strong">{sel.size} selected</span>{bulk([...sel])}<Btn size="xs" variant="ghost" className="end" onClick={() => onSelect?.([])}>Clear</Btn></div>}
    <div className="tbl-scroll"><table className="tbl" style={dense ? { fontSize: 12.5 } : undefined}>
      <thead><tr>
        {selectable && <th className="cb"><input type="checkbox" aria-label="Select page" checked={allOnPage} onChange={() => { const ids = view.map(rowKey); const n = new Set(sel); allOnPage ? ids.forEach(i => n.delete(i)) : ids.forEach(i => n.add(i)); onSelect?.([...n]) }} /></th>}
        {columns.map(c => <th key={c.key} className={cx(c.sort && 'sortable', c.num && 'num', c.className)} style={{ width: c.width }} onClick={() => c.sort && setSort(s => s?.key === c.key ? { key: c.key, dir: s.dir === 1 ? -1 : 1 } : { key: c.key, dir: 1 })} aria-sort={sort?.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>{c.header}{sort?.key === c.key && <span className="arr">{sort.dir === 1 ? '▲' : '▼'}</span>}</th>)}
      </tr></thead>
      <tbody>{view.map(r => { const id = rowKey(r); return <tr key={id} className={cx(onRowClick && 'click', sel.has(id) && 'sel')} onClick={() => onRowClick?.(r)} tabIndex={onRowClick ? 0 : undefined} onKeyDown={e => { if (e.key === 'Enter' && onRowClick) onRowClick(r) }}>
        {selectable && <td className="cb" onClick={e => e.stopPropagation()}><input type="checkbox" aria-label="Select row" checked={sel.has(id)} onChange={() => toggle(id)} /></td>}
        {columns.map(c => <td key={c.key} className={cx(c.num && 'num', c.className)}>{c.render(r)}</td>)}
      </tr> })}</tbody>
    </table>{!rows.length && (empty ?? <Empty title="No matching records" body="Try a different search or clear the filters." icon="search" />)}</div>
    {mobileCard && <div className="cards-m">{view.map(r => <div key={rowKey(r)} className="mcard" onClick={() => onRowClick?.(r)} role={onRowClick ? 'button' : undefined} tabIndex={onRowClick ? 0 : undefined}>{selectable && <input type="checkbox" checked={sel.has(rowKey(r))} onChange={() => toggle(rowKey(r))} onClick={e => e.stopPropagation()} aria-label="Select" style={{ marginTop: 3 }} />}<div className="grow">{mobileCard(r)}</div></div>)}{!rows.length && (empty ?? <Empty title="No matching records" icon="search" />)}</div>}
    {(rows.length > pageSize || footerNote) && <div className="tbl-foot"><span>{footerNote ?? `${rows.length} records`}</span>{rows.length > pageSize && <><span className="end tnum">{page * pageSize + 1}–{Math.min(rows.length, (page + 1) * pageSize)} of {rows.length}</span><Btn size="xs" icon="chevronLeft" title="Previous page" disabled={page === 0} onClick={() => setPage(p => p - 1)} /><Btn size="xs" icon="chevron" title="Next page" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)} /></>}</div>}
  </div>
}

// ------------------------------------------------------------ Kanban
export function Kanban<T>({ lanes, items, laneOf, keyOf, onMove, render, onOpen }: { lanes: { id: string; label: ReactNode; tone?: string }[]; items: T[]; laneOf: (t: T) => string; keyOf: (t: T) => string; onMove: (t: T, lane: string) => void; render: (t: T) => ReactNode; onOpen?: (t: T) => void }) {
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  return <div className="board">{lanes.map(l => { const list = items.filter(i => laneOf(i) === l.id); return (
    <div key={l.id} className={cx('lane', over === l.id && 'over')} onDragOver={e => { e.preventDefault(); setOver(l.id) }} onDragLeave={() => setOver(o => o === l.id ? null : o)} onDrop={e => { e.preventDefault(); setOver(null); const it = items.find(i => keyOf(i) === drag); if (it && laneOf(it) !== l.id) onMove(it, l.id); setDrag(null) }}>
      <div className="lane-h">{l.tone && <Badge tone={l.tone as Tone}>{l.label}</Badge>}{!l.tone && l.label}<span className="count">{list.length}</span></div>
      <div className="lane-b">{list.map(i => <div key={keyOf(i)} className={cx('kcard', drag === keyOf(i) && 'dragging')} draggable onDragStart={e => { setDrag(keyOf(i)); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', keyOf(i)) }} onDragEnd={() => { setDrag(null); setOver(null) }} onClick={() => onOpen?.(i)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') onOpen?.(i) }}>{render(i)}</div>)}{!list.length && <div className="faint xs" style={{ padding: '6px 4px 10px' }}>Drop here</div>}</div>
    </div>) })}</div>
}

// ------------------------------------------------------------ Date range
export function DateRange({ value, onChange }: { value: { from: string; to: string }; onChange: (v: { from: string; to: string }) => void }) {
  return <div className="row gap4"><input type="date" className="input sm" style={{ width: 140 }} value={value.from} max={value.to} onChange={e => onChange({ ...value, from: e.target.value })} aria-label="From" /><span className="faint">–</span><input type="date" className="input sm" style={{ width: 140 }} value={value.to} min={value.from} onChange={e => onChange({ ...value, to: e.target.value })} aria-label="To" /></div>
}

// ------------------------------------------------------------ misc hooks
export function useLocalState<T>(key: string, init: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => { try { const s = sessionStorage.getItem('sc:' + key); return s ? JSON.parse(s) : init } catch { return init } })
  return [v, (n: T) => { setV(n); try { sessionStorage.setItem('sc:' + key, JSON.stringify(n)) } catch { /* ignore */ } }]
}
const DrawerCtx = createContext<{ openRecord: (type: string, id: string) => void }>({ openRecord: () => {} })
export const useRecordDrawer = () => useContext(DrawerCtx)
export const RecordDrawerProvider = DrawerCtx.Provider
